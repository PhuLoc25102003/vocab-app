import { spawnSync } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { AUDIT_VIEWS, applyAuditView, auditPage } from './audit';

const stamp = Date.now();
const email = `e2e-quiz-gv-${stamp}@example.com`;
const setId = `e2e-quiz-set-${stamp}`;
const title = `Từ bí mật ${stamp}`;
const cards = [
  { term: 'cat', definition: 'con mèo' },
  { term: 'dog', definition: 'con chó' },
  { term: 'fish', definition: 'con cá' },
  { term: 'bird', definition: 'con chim' },
];

function sql(input: string) {
  const result = spawnSync('node', ['e2e/run-sql.mjs'], { input, encoding: 'utf8' });
  expect(result.status, result.stderr).toBe(0);
}

async function auditViews(page: Page, label: string) {
  const issues: string[] = [];
  for (const view of AUDIT_VIEWS) {
    await applyAuditView(page, view);
    issues.push(...(await auditPage(page, `${label} ${view.name}`)));
    await page.screenshot({
      path: `test-results/quiz-${label}-${view.width}.png`,
      fullPage: true,
    });
  }
  return issues;
}

/** Trả lời đúng mọi câu, riêng Nghe viết trả lời sai. Trả về số câu đúng. */
async function answerAll(page: Page): Promise<number> {
  let correct = 0;
  const questions = page.locator('li[id^="test-q-"]');
  await expect(questions).toHaveCount(cards.length);
  for (const question of await questions.all()) {
    const text = await question.innerText();
    if ((await question.getByRole('radio').count()) > 0) {
      const card = cards.find(({ term }) => text.includes(term));
      await question.getByText(card?.definition ?? '', { exact: true }).click();
      correct += 1;
      continue;
    }
    const card = cards.find(({ definition }) => text.includes(definition));
    await question.getByRole('textbox').fill(card?.term ?? 'sai');
    if (card) correct += 1;
  }
  return correct;
}

test('giáo viên mở phòng từ bộ riêng tư, học sinh không tài khoản vào bằng mã và làm bài', async ({
  browser,
  baseURL,
}) => {
  test.setTimeout(300_000);
  const teacher = await (await browser.newContext({ baseURL })).newPage();
  await teacher.goto('/register');
  await teacher.getByLabel('Tên hiển thị').fill('Cô Hoa');
  await teacher.getByLabel('Email').fill(email);
  await teacher.getByLabel('Mật khẩu', { exact: true }).fill('mat-khau-e2e-123');
  await teacher.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await teacher.waitForURL('**/dashboard');
  sql(`
    UPDATE "User" SET role = 'TEACHER' WHERE email = '${email}';
    INSERT INTO "StudySet" (id, "ownerId", title, visibility, "cardCount", "updatedAt")
      SELECT '${setId}', id, '${title}', 'PRIVATE', ${cards.length}, now()
      FROM "User" WHERE email = '${email}';
    INSERT INTO "Card" (id, "setId", position, term, definition, "updatedAt") VALUES
      ${cards.map((card, index) => `('${setId}-${index}', '${setId}', ${index}, '${card.term}', '${card.definition}', now())`).join(',\n      ')};
  `);

  await teacher.goto(`/sets/${setId}`);
  await teacher.getByRole('button', { name: 'Kiểm tra nhanh' }).click();
  await expect(teacher.getByRole('checkbox', { name: /Điền vào câu/ })).toBeDisabled();
  await teacher.screenshot({ path: 'test-results/quiz-create.png' });
  await teacher.getByRole('button', { name: 'Tạo phòng' }).click();
  await teacher.waitForURL('**/classes/quizzes/*');
  const code = (
    await teacher
      .getByText(/^[A-Z0-9]{6}$/)
      .filter({ visible: true })
      .first()
      .innerText()
  ).trim();

  // Học sinh: trình duyệt mới hoàn toàn, không có phiên đăng nhập.
  const student = await (await browser.newContext({ baseURL })).newPage();
  await student.goto('/quiz');
  await student.getByLabel('Mã phòng').fill(code.toLowerCase());
  await student.getByRole('button', { name: 'Vào phòng' }).click();
  await expect(student.getByRole('heading', { level: 1, name: title })).toBeVisible();
  const issues = await auditViews(student, 'join');
  await student.getByLabel('Họ tên của bạn').fill('Minh Anh 6A');
  await student.getByRole('button', { name: 'Bắt đầu làm bài' }).click();

  await expect(teacher.getByText('Minh Anh 6A')).toBeVisible({ timeout: 15_000 });
  const correct = await answerAll(student);
  expect(correct).toBeLessThan(cards.length);

  // Lỡ tải lại trang thì bài vẫn còn.
  await student.reload();
  await expect(student.getByRole('textbox').first()).not.toHaveValue('');
  issues.push(...(await auditViews(student, 'paper')));
  await student.getByRole('button', { name: 'Nộp bài' }).click();
  await expect(student.getByText(`Đúng ${correct}/${cards.length} câu`)).toBeVisible();
  issues.push(...(await auditViews(student, 'result')));

  // Trang giáo viên tự cập nhật, không cần tải lại.
  await expect(teacher.getByText(new RegExp(`Đúng ${correct}/${cards.length} câu`))).toBeVisible({
    timeout: 15_000,
  });
  issues.push(...(await auditViews(teacher, 'detail')));

  // Trang công khai không có AuthGate, người đã đăng nhập vẫn được điền sẵn tên.
  const member = await teacher.context().newPage();
  await member.goto(`/quiz/${code}`);
  await expect(member.getByLabel('Họ tên của bạn')).toHaveValue('Cô Hoa');
  await member.close();

  // Ở 360 px các nút này nằm trong menu ba chấm.
  await applyAuditView(teacher, AUDIT_VIEWS[0]);
  await teacher.getByRole('button', { name: 'Đóng phòng' }).click();
  await expect(teacher.getByRole('button', { name: 'Mở lại phòng' })).toBeVisible();
  const late = await (await browser.newContext({ baseURL })).newPage();
  await late.goto(`/quiz/${code}`);
  await expect(late.getByText('Phòng đã đóng')).toBeVisible();

  // Em đã đăng nhập làm phòng tắt xem đáp án ngay: có đáp án khi phòng đóng, xem lại trong tài khoản.
  await teacher.goto(`/sets/${setId}`);
  await teacher.getByRole('button', { name: 'Kiểm tra nhanh' }).click();
  await teacher.getByRole('switch', { name: /Cho xem đáp án/ }).click();
  await teacher.getByRole('button', { name: 'Tạo phòng' }).click();
  await teacher.waitForURL('**/classes/quizzes/*');
  const second = (
    await teacher
      .getByText(/^[A-Z0-9]{6}$/)
      .filter({ visible: true })
      .first()
      .innerText()
  ).trim();
  const pupil = await (await browser.newContext({ baseURL })).newPage();
  await pupil.goto('/register');
  await pupil.getByLabel('Tên hiển thị').fill('Gia Bảo');
  await pupil.getByLabel('Email').fill(`e2e-quiz-hs-${stamp}@example.com`);
  await pupil.getByLabel('Mật khẩu', { exact: true }).fill('mat-khau-e2e-123');
  await pupil.getByRole('button', { name: 'Tạo tài khoản' }).click();
  await pupil.waitForURL('**/dashboard');
  await pupil.goto(`/quiz/${second}`);
  await expect(pupil.getByLabel('Họ tên của bạn')).toHaveValue('Gia Bảo');
  await pupil.getByRole('button', { name: 'Bắt đầu làm bài' }).click();
  await answerAll(pupil);
  await pupil.getByRole('button', { name: 'Nộp bài' }).click();
  await expect(pupil.getByText('Đáp án sẽ hiện khi giáo viên đóng phòng.')).toBeVisible();
  issues.push(...(await auditViews(pupil, 'hidden')));
  await teacher.getByRole('button', { name: 'Đóng phòng' }).click();
  await expect(teacher.getByRole('button', { name: 'Mở lại phòng' })).toBeVisible();
  await pupil.getByRole('button', { name: 'Xem đã có đáp án chưa' }).click();
  await expect(pupil.getByRole('heading', { name: 'Xem lại bài' })).toBeVisible();
  await pupil.goto('/classes');
  await expect(pupil.getByRole('link', { name: title })).toBeVisible();
  issues.push(...(await auditViews(pupil, 'classes')));
  await pupil.getByRole('link', { name: title }).click();
  await expect(pupil.getByRole('heading', { name: 'Xem lại bài' })).toBeVisible();
  issues.push(...(await auditViews(pupil, 'mine')));

  await teacher.goto('/classes/quizzes');
  await expect(teacher.getByText('1/1 em đã nộp')).toHaveCount(2);
  issues.push(...(await auditViews(teacher, 'list')));
  expect(issues).toEqual([]);
});
