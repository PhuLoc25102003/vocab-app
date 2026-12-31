import type { SetTopic } from '@vocab/shared';

/**
 * Ảnh đã duyệt từng tấm cho bộ chủ đề và bộ dịp lễ, theo từ viết thường. Từ trừu tượng
 * không có ảnh. Khoá `từ@chủ đề` dùng khi một từ mang nghĩa khác trong chủ đề đó.
 */
const IMAGES: Record<string, string> = {
  '3d printer':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/255b82ff-625f-4749-b417-bda1c4d69e86.webp',
  ant: 'https://images.unsplash.com/photo-1588470045344-4393b295297c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YW50fGVufDF8MHx8fDE3OTU5MzExMTd8MA&ixlib=rb-4.1.0&q=80&w=1080',
  apple:
    'https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YXBwbGV8ZW58MXwwfHx8MTc5NTg4Njg3MHww&ixlib=rb-4.1.0&q=80&w=1080',
  'apricot blossom':
    'https://images.unsplash.com/photo-1677283224636-f6c2eff879ec?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8eWVsbG93JTIwYXByaWNvdCUyMGJsb3Nzb218ZW58MXwwfHx8MTc5NTg3NDI2NHww&ixlib=rb-4.1.0&q=80&w=1080',
  architect:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1964bf2a-f2d7-4ad8-a5eb-4925138609b0.webp',
  artist:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/63eecaf4-0253-4f3b-bf98-0673e21da8a4.webp',
  astronaut:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/ef51fc50-a181-42e5-b646-46bf0ebbd6d4.webp',
  autumn:
    'https://images.unsplash.com/photo-1523712999610-f77fbcfc3843?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YXV0dW1uJTIwbGVhdmVzfGVufDF8MHx8fDE3OTU5MzExMTR8MA&ixlib=rb-4.1.0&q=80&w=1080',
  baby: 'https://images.unsplash.com/photo-1510154221590-ff63e90a136f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YmFieXxlbnwxfDB8fHwxNzk1ODgzMjAwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  baker:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4e6c6691-9be7-4eb4-ae15-b5ae0f718e0c.webp',
  banana:
    'https://images.unsplash.com/photo-1640958900081-7b069dd23e9c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YmFuYW5hfGVufDF8MHx8fDE3OTU4ODY4NzF8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'banyan tree':
    'https://images.unsplash.com/photo-1502082553048-f009c37129b9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YmFueWFuJTIwdHJlZXxlbnwxfDB8fHwxNzk1ODcwNTg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  'bat@holidays':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6aebd5c5-c8a0-4f28-b1e5-d723e541a6b6.webp',
  battery:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/52f37565-5b76-46d1-9e90-730dc9fa5929.webp',
  beach:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YmVhY2h8ZW58MXwwfHx8MTc5NTg5NDI0OXww&ixlib=rb-4.1.0&q=80&w=1080',
  beak: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9b62bc2c-4412-4c1e-b756-1701665bc430.webp',
  bear: 'https://images.unsplash.com/photo-1551792714-9a8b35338793?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8NHx8YmVhcnxlbnwwfDB8fHwxNzk1MzI2NDY2fDA&ixlib=rb-4.1.0&q=80&w=1080',
  bee: 'https://images.unsplash.com/photo-1568526381923-caf3fd520382?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YmVlfGVufDB8MHx8fDE3OTUzMjY0NzB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  beef: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/2237c8d9-ade5-4140-9fd9-879874311786.webp',
  bell: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/95f16cd3-bb69-4d38-aca6-f6f999b946c5.webp',
  bin: 'https://images.unsplash.com/photo-1604187351574-c75ca79f5807?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dHJhc2glMjBiaW58ZW58MXwwfHx8MTc5NTkyMzczNXww&ixlib=rb-4.1.0&q=80&w=1080',
  bird: 'https://images.unsplash.com/photo-1486365227551-f3f90034a57c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YmlyZHxlbnwwfDB8fHwxNzk1MzI2NDc0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  birthday:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/54fc866f-b078-4f7f-a350-95720b4e8dbb.webp',
  'black cat':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a4027a81-4d34-494b-ad1a-2d22daa1f227.webp',
  board:
    'https://images.unsplash.com/photo-1711062717319-393e424a3538?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2xhc3Nyb29tJTIwYmxhY2tib2FyZHxlbnwxfDB8fHwxNzk1ODk0MjM1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  boil: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c8278199-1bc3-49d7-9988-ac5f0d945307.webp',
  book: 'https://images.unsplash.com/photo-1610116306796-6fea9f4fae38?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Ym9va3xlbnwxfDB8fHwxNzk1ODk0MjM1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  bottle:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/14220676-fd47-470a-a4f1-db87f13cbc2d.webp',
  bread:
    'https://images.unsplash.com/photo-1598373182133-52452f7691ef?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YnJlYWR8ZW58MXwwfHx8MTc5NTg4Njg3Mnww&ixlib=rb-4.1.0&q=80&w=1080',
  breakfast:
    'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8YnJlYWtmYXN0fGVufDF8MHx8fDE3OTU4ODY4NzN8MA&ixlib=rb-4.1.0&q=80&w=1080',
  broomstick:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/8afda533-e2ef-4085-842d-fd95e2499d2e.webp',
  builder:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d6364879-54ee-45fb-8d9a-26e40ae7835e.webp',
  businessman:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/455d6d1c-9eac-4f79-a357-c64bed538a15.webp',
  butterfly:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/359a4b1d-7105-4381-9c21-e06ac4feaf77.webp',
  cake: 'https://images.unsplash.com/photo-1606983340126-99ab4feaa64a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2FrZXxlbnwxfDB8fHwxNzk1ODg2ODczfDA&ixlib=rb-4.1.0&q=80&w=1080',
  calculator:
    'https://images.unsplash.com/photo-1648201637025-1c77b9be3013?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2FsY3VsYXRvcnxlbnwxfDB8fHwxNzk1ODc4NzcwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  calligraphy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/dc98707d-9d75-429f-bbd4-4119898f9522.webp',
  camel:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/445a8ba7-de10-4324-a5b7-f26bccba61fe.webp',
  camera:
    'https://images.unsplash.com/photo-1510127034890-ba27508e9f1c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2FtZXJhfGVufDF8MHx8fDE3OTU4OTA1NTZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'candied fruit':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6e1cb695-dfb2-4b73-b1e7-7d74ad89da2d.webp',
  candle:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/97231d80-6c2a-4b90-b58f-24e7e2cba3c4.webp',
  candy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f78fd012-a500-4601-90ea-ddda1f598ec6.webp',
  canteen:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/43f77b4c-1ed8-48e0-81b2-cbcb411da1ef.webp',
  'carp lantern':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/616686c3-ed3b-499a-8461-78b8cf3985a4.webp',
  carrot:
    'https://images.unsplash.com/photo-1633380110125-f6e685676160?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2Fycm90fGVufDF8MHx8fDE3OTU4ODY4NzR8MA&ixlib=rb-4.1.0&q=80&w=1080',
  cat: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2F0fGVufDB8MHx8fDE3OTUzMjY0Nzd8MA&ixlib=rb-4.1.0&q=80&w=1080',
  chair:
    'https://images.unsplash.com/photo-1640938776314-4d303f8a1380?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2hhaXJ8ZW58MXwwfHx8MTc5NTg5MDU1Nnww&ixlib=rb-4.1.0&q=80&w=1080',
  charger:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1102f56f-00e0-4b4a-8cc9-93bb3869db88.webp',
  cheese:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a2d0034b-a59b-4d66-ac7f-f52fe62bea02.webp',
  'chicken@food':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/ec54eaec-d8ce-4f91-a3b9-90dcb46ba4cd.webp',
  chimney:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/2ccb3c6b-6f55-4494-bb4d-37d589739a83.webp',
  'christmas tree':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/5a3ef129-08d0-41e7-8dc9-1745de009766.webp',
  'chung cake':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b628af79-3cd1-4fe9-b0f0-d14acfcc3dde.webp',
  classroom:
    'https://images.unsplash.com/photo-1580582932707-520aed937b7b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2xhc3Nyb29tfGVufDF8MHx8fDE3OTU4OTQyMzZ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  clean:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9c0ecd77-36a7-4925-a767-351ea890c8e9.webp',
  clock:
    'https://images.unsplash.com/photo-1563861826100-9cb868fdbe1c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8d2FsbCUyMGNsb2NrfGVufDF8MHx8fDE3OTU4OTA1NTd8MA&ixlib=rb-4.1.0&q=80&w=1080',
  cloud:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a6b74259-a200-4586-89d4-d0e94d6f44e9.webp',
  cloudy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d7a45351-8348-47b8-980f-72f319373498.webp',
  cold: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7394ced4-810e-4007-961e-1c033b8bf12c.webp',
  colleague:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/81e684d6-a6f6-4150-be5f-860a9b7d1f09.webp',
  compost:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1aff8d72-caa9-49f3-93ae-a5739771a49a.webp',
  computer:
    'https://images.unsplash.com/photo-1498050108023-c5249f4df085?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y29tcHV0ZXJ8ZW58MXwwfHx8MTc5NTg5MDU1N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  'computer room':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/79e5cbd8-1d2a-49fc-b0b2-2570f76cf7b4.webp',
  cook: 'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y29va2luZ3xlbnwxfDB8fHwxNzk1OTIzNzMwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  cow: 'https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8Y293fGVufDB8MHx8fDE3OTUzMjY0ODN8MA&ixlib=rb-4.1.0&q=80&w=1080',
  crayon:
    'https://images.unsplash.com/photo-1694390187432-25f23879c838?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y3JheW9uc3xlbnwxfDB8fHwxNzk1ODk0MjM3fDA&ixlib=rb-4.1.0&q=80&w=1080',
  crocodile:
    'https://images.unsplash.com/photo-1471005197911-88e9d4a7834d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8Y3JvY29kaWxlfGVufDB8MHx8fDE3OTUzMjY0ODd8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'cut down':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/2d464e23-8bf6-452e-bc29-d47a98a934a7.webp',
  dancer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b86f0a2d-a4a1-4061-bd21-f245e41a9086.webp',
  deer: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/31de8947-dc7e-4945-aa13-97a8902c41b0.webp',
  deforestation:
    'https://images.unsplash.com/photo-1645430786128-1d092f77d5bc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8ZGVmb3Jlc3RhdGlvbnxlbnwxfDB8fHwxNzk1ODc3ODc2fDA&ixlib=rb-4.1.0&q=80&w=1080',
  dentist:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7173223c-8e1d-467a-bb05-185d641a9df7.webp',
  desk: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1822cd19-dfc3-4bdb-b831-b441aac20a5a.webp',
  dessert:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/77ac90e2-a569-490a-88c1-cb5a42ca6688.webp',
  dinner:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/579f8d0b-bbbf-444b-9b39-30bbd4db9d0e.webp',
  'do the washing-up':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/64121a94-f973-43fb-8bb6-77c8ed251249.webp',
  doctor:
    'https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZG9jdG9yfGVufDF8MHx8fDE3OTU5MjAwMzl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  dog: 'https://images.unsplash.com/photo-1561037404-61cd46aa615b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZG9nfGVufDB8MHx8fDE3OTUzMzQzNDB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  dolphin:
    'https://images.unsplash.com/photo-1607153333879-c174d265f1d2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8ZG9scGhpbnxlbnwxfDB8fHwxNzk1OTEyNjYwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  downpour:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/185e0d6a-9004-4d89-b154-2ceab9af417e.webp',
  driver:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a771d9e3-2217-49b4-accd-648244bff62d.webp',
  drizzle:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/82c2c3a3-ac6d-4841-a8ac-8872f5cc4b1f.webp',
  drone:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f0c37b6d-877e-4895-9151-5a30e9cfce8c.webp',
  drought:
    'https://images.unsplash.com/photo-1593349783603-654a7069d88d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZHJvdWdodCUyMGNyYWNrZWQlMjBlYXJ0aHxlbnwxfDB8fHwxNzk1ODc3ODg4fDA&ixlib=rb-4.1.0&q=80&w=1080',
  drum: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/01518815-8604-4fb1-84f6-620597133803.webp',
  dry: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/35b08051-4c06-43af-90c7-12c95212ea5f.webp',
  duck: 'https://images.unsplash.com/photo-1459682687441-7761439a709d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZHVja3xlbnwwfDB8fHwxNzk1MzI2NDkyfDA&ixlib=rb-4.1.0&q=80&w=1080',
  earth:
    'https://images.unsplash.com/photo-1614730321146-b6fa6a46bcb4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZWFydGglMjBmcm9tJTIwc3BhY2V8ZW58MXwwfHx8MTc5NTg3ODc1N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  egg: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZWdnfGVufDF8MHx8fDE3OTU4ODY4Nzh8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'electric car':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/75662e89-f448-4f3a-80a5-7f419c61bbcb.webp',
  elephant:
    'https://images.unsplash.com/photo-1557050543-4d5f4e07ef46?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZWxlcGhhbnR8ZW58MHwwfHx8MTc5NTMyNjUxNnww&ixlib=rb-4.1.0&q=80&w=1080',
  emission:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/35624982-0f06-4603-9660-93510c1bf6a4.webp',
  engineer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/2a8b6ca4-64d0-4364-8696-004d376ae3e0.webp',
  factory:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/17ef67aa-2243-42d9-9a5d-d711e8ad021a.webp',
  family:
    'https://images.unsplash.com/photo-1542037104857-ffbb0b9155fb?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmFtaWx5fGVufDF8MHx8fDE3OTU4ODMyMDJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'family reunion':
    'https://images.unsplash.com/photo-1547573854-74d2a71d0826?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmFtaWx5JTIwZ2F0aGVyaW5nJTIwZGlubmVyfGVufDF8MHx8fDE3OTU4NzQyNjV8MA&ixlib=rb-4.1.0&q=80&w=1080',
  farmer:
    'https://images.unsplash.com/photo-1605000797499-95a51c5269ae?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmFybWVyfGVufDF8MHx8fDE3OTU5MjAwMzl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  father:
    'https://images.unsplash.com/photo-1560328055-e938bb2ed50a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmF0aGVyJTIwYW5kJTIwY2hpbGR8ZW58MXwwfHx8MTc5NTg4MzIwMXww&ixlib=rb-4.1.0&q=80&w=1080',
  feast:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f2885b39-85c4-46f4-977f-004ea1e80700.webp',
  feather:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d91d44a2-f61c-43d2-a165-a93cb6b65e81.webp',
  firefighter:
    'https://images.unsplash.com/photo-1576707995936-a6cffe26ef7b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmlyZWZpZ2h0ZXJ8ZW58MXwwfHx8MTc5NTkyMDAzOHww&ixlib=rb-4.1.0&q=80&w=1080',
  firework:
    'https://images.unsplash.com/photo-1560986752-2e31d9507413?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmlyZXdvcmtzfGVufDF8MHx8fDE3OTU5MDg5OTB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  fish: 'https://images.unsplash.com/photo-1578507065211-1c4e99a5fd24?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZmlzaHxlbnwwfDB8fHwxNzk1NjkxNjc1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  fisherman:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1ad8db4c-d41b-41f9-b1c5-c4eb68e974b0.webp',
  flood:
    'https://images.unsplash.com/photo-1485617359743-4dc5d2e53c89?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8Zmxvb2R8ZW58MXwwfHx8MTc5NTg3Nzg4OHww&ixlib=rb-4.1.0&q=80&w=1080',
  flower:
    'https://images.unsplash.com/photo-1471899236350-e3016bf1e69e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Zmxvd2VyfGVufDF8MHx8fDE3OTU4OTA1NjB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  fog: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9c3a7a02-16ee-4041-9a91-d60b2506acbb.webp',
  foggy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/fe7a5509-1584-40b9-bb99-258de99c5ac1.webp',
  footballer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1f22b81e-1073-4597-8843-429f80ebed1e.webp',
  forest:
    'https://images.unsplash.com/photo-1448375240586-882707db888b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Zm9yZXN0fGVufDF8MHx8fDE3OTU5MDg5Nzl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  fox: 'https://images.unsplash.com/photo-1474511320723-9a56873867b5?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Zm94fGVufDF8MHx8fDE3OTU5MjM3MzV8MA&ixlib=rb-4.1.0&q=80&w=1080',
  freezing:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/968635e4-b2dc-4be4-a029-c125cd898219.webp',
  friend:
    'https://images.unsplash.com/photo-1506869640319-fe1a24fd76dc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZnJpZW5kc3xlbnwxfDB8fHwxNzk1ODg2ODYzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  frog: 'https://images.unsplash.com/photo-1496070242169-b672c576566b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZnJvZ3xlbnwwfDB8fHwxNzk1MzI2NTIxfDA&ixlib=rb-4.1.0&q=80&w=1080',
  fruit:
    'https://images.unsplash.com/photo-1610832958506-aa56368176cf?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZnJ1aXR8ZW58MXwwfHx8MTc5NTg4Njg4MHww&ixlib=rb-4.1.0&q=80&w=1080',
  fry: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/13e69feb-724c-415a-a05e-dc6ee10faf69.webp',
  'full moon':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d7726835-e97f-4245-87b8-e45cfb3ce89f.webp',
  fur: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9ae0efde-a64c-4fd1-bfdf-bb3049dfa16f.webp',
  game: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4ec3c7a6-26d3-48d8-b244-b47ce0fd6d18.webp',
  garden:
    'https://images.unsplash.com/photo-1594498653385-d5172c532c00?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z2FyZGVufGVufDF8MHx8fDE3OTU4OTA1NjB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  gardener:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d48aa345-9d4e-477d-b13b-165cbe9cc4bd.webp',
  generation:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e41eefcd-efc3-43d1-ad01-26e837d48919.webp',
  geography:
    'https://images.unsplash.com/photo-1521295121783-8a321d551ad2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z2xvYmUlMjBnZW9ncmFwaHl8ZW58MXwwfHx8MTc5NTkwMTYyNHww&ixlib=rb-4.1.0&q=80&w=1080',
  'get married':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6c68947c-8b7d-42f2-a68f-75a45602c1d7.webp',
  ghost:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/688f2c69-c8fa-406b-b991-183852ab1aff.webp',
  'gingerbread man':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/008cf432-51cc-4ba8-8cbb-34619e07be35.webp',
  giraffe:
    'https://images.unsplash.com/photo-1589306661079-8b34ef390d3e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8NXx8Z2lyYWZmZXxlbnwwfDB8fHwxNzk1MzI2NTIzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  glue: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/eee009ea-d9bd-4f06-8a41-fb5a46224d35.webp',
  goat: 'https://images.unsplash.com/photo-1524024973431-2ad916746881?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z29hdHxlbnwwfDB8fHwxNzk1MzM0MzU5fDA&ixlib=rb-4.1.0&q=80&w=1080',
  graduate:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/009754fb-75d9-4c36-a483-4d15f5d2a6d4.webp',
  grandfather:
    'https://images.unsplash.com/photo-1555888997-03e986fc157b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z3JhbmRmYXRoZXJ8ZW58MXwwfHx8MTc5NTg4Njg2NHww&ixlib=rb-4.1.0&q=80&w=1080',
  grandmother:
    'https://images.unsplash.com/photo-1593100126453-19b562a800c1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z3JhbmRtYSUyMHdpdGglMjBjaGlsZHxlbnwxfDB8fHwxNzk1ODg2ODY1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  grandparents:
    'https://images.unsplash.com/photo-1657664043009-c4975cb4eed3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z3JhbmRwYXJlbnRzfGVufDF8MHx8fDE3OTU5MzQ3ODh8MA&ixlib=rb-4.1.0&q=80&w=1080',
  grapes:
    'https://images.unsplash.com/photo-1537640538966-79f369143f8f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z3JhcGVzfGVufDF8MHx8fDE3OTU4ODY4ODB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  grass:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b164e5d7-0c86-4ec9-a8af-ef6ac00fd69d.webp',
  grill:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a6911ac8-75a0-437a-a7cb-530bd6519d8c.webp',
  gym: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z3ltfGVufDF8MHx8fDE3OTU5MTI2NjV8MA&ixlib=rb-4.1.0&q=80&w=1080',
  hail: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9cc7f1d8-00a8-410c-90b0-e4e27118f776.webp',
  hairdresser:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/798002cc-e6cf-4b81-ab26-0e3e345bfddc.webp',
  hardware:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9ca60ea7-a77b-438e-a823-e850b388be5a.webp',
  'haunted house':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c8cea9f5-b73c-485d-bbc9-bbbb8e7041ca.webp',
  headphones:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d3916f81-887d-4059-a9f0-93a49239b6f0.webp',
  hen: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/ccd35373-06cd-44d9-a1e0-d39718867634.webp',
  herd: 'https://images.unsplash.com/photo-1705849441027-e366643921b3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8aGVyZGluZyUyMGNhdHRsZXxlbnwxfDB8fHwxNzk1ODcwNTc1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  home: 'https://images.unsplash.com/photo-1641232458416-feace752b346?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y296eSUyMGhvbWV8ZW58MXwwfHx8MTc5NTg5MDU2MXww&ixlib=rb-4.1.0&q=80&w=1080',
  homework:
    'https://images.unsplash.com/photo-1560785496-3c9d27877182?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8aG9tZXdvcmt8ZW58MXwwfHx8MTc5NTkwMTYyNHww&ixlib=rb-4.1.0&q=80&w=1080',
  honey:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/897920a1-e48c-45c9-bcd4-b8b5045f29e8.webp',
  horse:
    'https://images.unsplash.com/photo-1547581849-38ba650ad0de?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8aG9yc2V8ZW58MHwwfHx8MTc5NTMyNjUzMHww&ixlib=rb-4.1.0&q=80&w=1080',
  hot: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e16fc42c-2bd9-4a94-bf94-156fee339ce0.webp',
  housework:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/8c0c00eb-4532-4207-9200-73c70366dbe7.webp',
  hug: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/addaebc6-2511-4731-bab5-6a99de2b9263.webp',
  ice: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f1bb7d9b-d9bf-4241-9b11-52165e03000f.webp',
  'ice cream':
    'https://images.unsplash.com/photo-1629385701021-fcd568a743e8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8aWNlJTIwY3JlYW18ZW58MXwwfHx8MTc5NTg4Njg4MXww&ixlib=rb-4.1.0&q=80&w=1080',
  ingredient:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/820e817f-0235-4e82-b365-98d1b01340f9.webp',
  interview:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c53d49b5-da13-44d3-b76b-2db4da76575f.webp',
  "jack-o'-lantern":
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6d05d7cd-4164-4a90-ae49-f6816dea38ea.webp',
  juice:
    'https://images.unsplash.com/photo-1603569283847-aa295f0d016a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8anVpY2V8ZW58MXwwfHx8MTc5NTg4Njg4MXww&ixlib=rb-4.1.0&q=80&w=1080',
  'junk food':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7c5019c5-c53d-4273-89e3-28d835c6a0d1.webp',
  kangaroo:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d5677f6f-c4a5-4c1f-87b7-623a4d5d94c7.webp',
  keyboard:
    'https://images.unsplash.com/photo-1587829741301-dc798b83add3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8a2V5Ym9hcmR8ZW58MXwwfHx8MTc5NTg5NDIzOHww&ixlib=rb-4.1.0&q=80&w=1080',
  'kumquat tree':
    'https://images.unsplash.com/photo-1519966283370-ba7869cd01ac?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8a3VtcXVhdCUyMHRyZWV8ZW58MHwwfHx8MTc5NTYxMjY1NXww&ixlib=rb-4.1.0&q=80&w=1080',
  lake: 'https://images.unsplash.com/photo-1501785888041-af3ef285b470?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8bGFrZXxlbnwxfDB8fHwxNzk1OTA4OTc5fDA&ixlib=rb-4.1.0&q=80&w=1080',
  landfill:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/393c71ab-8373-4d9c-b505-dca49bfd069f.webp',
  lantern:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/0ffd147f-6e85-45e3-a54c-d7784cfca9a2.webp',
  laptop:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b495ff5f-ffba-413a-8fdd-3e8a2a60347e.webp',
  leaf: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6f07babc-cc7a-4a2d-ab74-1ab2016424a0.webp',
  lemonade:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/64f2481a-85a8-48b1-8673-064ef6f27a52.webp',
  library:
    'https://images.unsplash.com/photo-1588580000645-4562a6d2c839?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bGlicmFyeXxlbnwxfDB8fHwxNzk1OTAxNjI1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  'light bulb':
    'https://images.unsplash.com/photo-1552862750-746b8f6f7f25?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bGlnaHQlMjBidWxifGVufDF8MHx8fDE3OTU4Nzg3NTB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  lightning:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/8db2fe56-99ed-4a91-bc91-8c9e57adfd6e.webp',
  lion: 'https://images.unsplash.com/photo-1546182990-dffeafbe841d?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bGlvbnxlbnwxfDB8fHwxNzk1OTE2Mzc0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  'lion dance':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/5f36aaf0-8823-41da-9448-af3e7b494ce3.webp',
  litter:
    'https://images.unsplash.com/photo-1592212732172-dd986bac53c4?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bGl0dGVyfGVufDF8MHx8fDE3OTU5MDg5ODh8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'lucky money':
    'https://images.unsplash.com/photo-1707328617253-46cf5fdac71b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MTF8fGx1Y2t5JTIwbW9uZXl8ZW58MHwwfHx8MTc5NTYwODQ2N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  map: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6ab599ca-f045-47c3-8c03-6fa6a0a28f55.webp',
  mask: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f34d4219-2dca-476c-8c2f-f344214e38b6.webp',
  mechanic:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/88ac1b36-8e12-4ed1-b05d-862d3066a0b6.webp',
  microphone:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/615a5b6f-458d-4325-8f40-d445e1a585c1.webp',
  'mid-autumn festival':
    'https://images.unsplash.com/photo-1729238741109-608576d79fa7?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bW9vbmNha2VzJTIwbGFudGVybnxlbnwxfDB8fHwxNzk1OTMxMTAxfDA&ixlib=rb-4.1.0&q=80&w=1080',
  milk: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/aca35edf-afe8-42d6-ac84-8fd9c6ccc04c.webp',
  mix: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/85b91307-9ea3-43e7-964d-07e39b854e32.webp',
  monkey:
    'https://images.unsplash.com/photo-1540573133985-87b6da6d54a9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bW9ua2V5fGVufDB8MHx8fDE3OTUzMjY1Mzh8MA&ixlib=rb-4.1.0&q=80&w=1080',
  monster:
    'https://images.unsplash.com/photo-1588507648828-ac6ff2e9fb4e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bW9uc3RlciUyMHRveXxlbnwxfDB8fHwxNzk1ODk3OTMwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  moon: 'https://images.unsplash.com/photo-1522030299830-16b8d3d049fe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bW9vbnxlbnwxfDB8fHwxNzk1OTE2MzM5fDA&ixlib=rb-4.1.0&q=80&w=1080',
  mooncake:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/2ac18b13-1fe1-40b0-b5a4-c63c11f90a0a.webp',
  moonlight:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9c858a39-4834-4424-9a48-34df62f73c81.webp',
  mother:
    'https://images.unsplash.com/photo-1581998392741-67879e0ef04a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bW90aGVyfGVufDF8MHx8fDE3OTU4ODY4Njh8MA&ixlib=rb-4.1.0&q=80&w=1080',
  mountain:
    'https://images.unsplash.com/photo-1454496522488-7a8e488e8606?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8bW91bnRhaW58ZW58MXwwfHx8MTc5NTkwODk4NXww&ixlib=rb-4.1.0&q=80&w=1080',
  'mouse@animals':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b5d05b51-3a42-4db5-ba10-32b599a6bf15.webp',
  'mouse@technology':
    'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y29tcHV0ZXIlMjBtb3VzZXxlbnwxfDB8fHwxNzk1ODk0MjM5fDA&ixlib=rb-4.1.0&q=80&w=1080',
  musician:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1c26fd2f-e77b-448e-a597-f4d99223381f.webp',
  nature:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/fbb9940f-4030-4447-bed9-7d129d653e80.webp',
  nest: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/27d5bc83-dec8-4e9b-b803-4850b0c9aa23.webp',
  'new clothes':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/cc466fc8-d820-4793-93a8-c57a859444ae.webp',
  "new year's eve":
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/727c32f6-e0d7-4e45-820c-534bb67aecad.webp',
  noodles:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/af35b1ca-2347-427d-85fc-afec0ba89b96.webp',
  notebook:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/0fef93b5-652c-48ce-89e0-d56110e18e42.webp',
  nurse:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4c282c8e-9a94-4480-bcd3-862ab12cecce.webp',
  orange:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/87671241-b465-415b-9fc8-23848edd5f4a.webp',
  ornament:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4f30774d-e4cb-4471-b667-0d27b653f6fa.webp',
  overcast:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c3e482d5-5355-4a4b-9bbc-b5d8c7d2e45e.webp',
  owl: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b0f9122b-ddfb-4deb-94a6-99b8621bff3e.webp',
  pagoda:
    'https://images.unsplash.com/photo-1526481280693-3bfa7568e0f3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8NHx8cGFnb2RhfGVufDF8MHx8fDE3OTU4NzQyNjF8MA&ixlib=rb-4.1.0&q=80&w=1080',
  parents:
    'https://images.unsplash.com/photo-1628676348963-f88c671333f6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGFyZW50cyUyMHdpdGglMjBjaGlsZHxlbnwxfDB8fHwxNzk1OTM0Nzg4fDA&ixlib=rb-4.1.0&q=80&w=1080',
  park: 'https://images.unsplash.com/photo-1585938389612-a552a28d6914?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGFya3xlbnwxfDB8fHwxNzk1ODk0MjMyfDA&ixlib=rb-4.1.0&q=80&w=1080',
  parrot:
    'https://images.unsplash.com/photo-1604826010917-65cf53d6249b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGFycm90fGVufDF8MHx8fDE3OTU5MjM3MjF8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'peach blossom':
    'https://images.unsplash.com/photo-1615045888740-fae1556c0e9e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGVhY2glMjBibG9zc29tc3xlbnwwfDB8fHwxNzk1NjEyNjYwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  peacock:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c248d0de-0cd2-4266-8021-78cdc1469a01.webp',
  peel: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f332d01c-14d6-47ea-baea-30ef25534ee7.webp',
  pen: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGVufGVufDF8MHx8fDE3OTU4OTQyNDJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  pencil:
    'https://images.unsplash.com/photo-1667687435942-4fdff73a3ed6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGVuY2lsfGVufDF8MHx8fDE3OTU4OTQyNDJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'pencil case':
    'https://images.unsplash.com/photo-1632822300275-9867abf24bbe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGVuY2lsJTIwY2FzZXxlbnwxfDB8fHwxNzk1OTAxNjI1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  penguin:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/eb9eddf0-d615-4347-b2ed-d3f4fdc394b1.webp',
  pet: 'https://images.unsplash.com/photo-1623387641168-d9803ddd3f35?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8N3x8cGV0fGVufDB8MHx8fDE3OTUzMjY1NDl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  pho: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/36ba4d93-e0b5-4125-9edd-f535618c459e.webp',
  phone:
    'https://images.unsplash.com/photo-1512428559087-560fa5ceab42?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGhvbmUlMjBjYWxsfGVufDF8MHx8fDE3OTU5MDE2MDV8MA&ixlib=rb-4.1.0&q=80&w=1080',
  photographer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/fa44bcfa-a460-4d6f-8b92-b8794110dbcb.webp',
  pig: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/508c6c59-5779-4cce-a311-33615a4f6b62.webp',
  pilot:
    'https://images.unsplash.com/photo-1493673155827-a7617e74a0ca?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGlsb3R8ZW58MXwwfHx8MTc5NTkyMDAzOHww&ixlib=rb-4.1.0&q=80&w=1080',
  pizza:
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGl6emF8ZW58MXwwfHx8MTc5NTkzMTEwNHww&ixlib=rb-4.1.0&q=80&w=1080',
  plant:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b29f1048-c220-4128-853b-3c987b8d3ff5.webp',
  'plant trees':
    'https://images.unsplash.com/photo-1625758476104-f2ed6c81248f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8cGxhbnRpbmclMjB0cmVlc3xlbnwxfDB8fHwxNzk1OTA4OTk1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  'plastic bag':
    'https://images.unsplash.com/photo-1637251393438-30eca8828253?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGxhc3RpYyUyMGJhZ3xlbnwxfDB8fHwxNzk1OTE2MzQzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  playground:
    'https://images.unsplash.com/photo-1575783970733-1aaedde1db74?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cGxheWdyb3VuZHxlbnwxfDB8fHwxNzk1ODk0MjMzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  polluted:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7722acaa-3677-4aa4-8f4f-1f9b00a80ae3.webp',
  pollution:
    'https://images.unsplash.com/flagged/photo-1572213426852-0e4ed8f41ff6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cG9sbHV0aW9ufGVufDF8MHx8fDE3OTU5MTYzNDV8MA&ixlib=rb-4.1.0&q=80&w=1080',
  pomelo:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/51299c7a-321c-4652-816b-1f72c8788007.webp',
  pork: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4d315eb5-0db9-4ec7-8aed-0c68c2723e7e.webp',
  postman:
    'https://images.unsplash.com/photo-1554620158-d8d5c2f3a27b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8bWFpbCUyMGNhcnJpZXJ8ZW58MXwwfHx8MTc5NTkyMDA0MHww&ixlib=rb-4.1.0&q=80&w=1080',
  pour: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/077609e3-a021-4f0e-88f0-1db98f7f6523.webp',
  present:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7ce30e2c-3305-4c47-9308-22f656268a7f.webp',
  printer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/47b607a5-9a22-4c39-9024-dd0d690df6a2.webp',
  programmer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/78712e43-7240-48d3-95de-68f753ee4030.webp',
  pumpkin:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6bb07343-e2a9-4e16-8914-5ce5413def0b.webp',
  rabbit:
    'https://images.unsplash.com/photo-1591561582301-7ce6588cc286?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cmFiYml0fGVufDF8MHx8fDE3OTU5MjAwNTB8MA&ixlib=rb-4.1.0&q=80&w=1080',
  radio:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a817c9c1-65f6-4098-b0db-bb6cac8a958c.webp',
  rain: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/3c777f0c-4a0e-4867-8752-b4ac0a846e34.webp',
  rainbow:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/631394ef-dbec-4f4f-9139-8ca6c3c1ffbe.webp',
  raincoat:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e1cd68cd-22bc-4a9a-83cf-f7a0c7601e18.webp',
  rainy:
    'https://images.unsplash.com/photo-1519692933481-e162a57d6721?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cmFpbnklMjBkYXl8ZW58MXwwfHx8MTc5NTkxMjY3Mnww&ixlib=rb-4.1.0&q=80&w=1080',
  receptionist:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b6735fa1-c484-4018-97a7-1aaf75726bee.webp',
  recycle:
    'https://images.unsplash.com/photo-1604187351574-c75ca79f5807?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cmVjeWNsZXxlbnwxfDB8fHwxNzk1OTE2MzQzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  'red envelope':
    'https://images.unsplash.com/photo-1707328617253-46cf5fdac71b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MTF8fGx1Y2t5JTIwbW9uZXl8ZW58MHwwfHx8MTc5NTYwODQ2N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  reindeer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/0cd383a1-bf27-476f-b3ac-4bcff6b60e4f.webp',
  'renewable energy':
    'https://images.unsplash.com/photo-1509391366360-2e959784a276?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c29sYXIlMjBwYW5lbHMlMjB3aW5kJTIwdHVyYmluZXN8ZW58MXwwfHx8MTc5NTg3Nzg3Nnww&ixlib=rb-4.1.0&q=80&w=1080',
  rice: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cmljZXxlbnwxfDB8fHwxNzk1ODkwNTUwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  river:
    'https://images.unsplash.com/photo-1437482078695-73f5ca6c96e2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8cml2ZXJ8ZW58MXwwfHx8MTc5NTkwODk3OXww&ixlib=rb-4.1.0&q=80&w=1080',
  robot:
    'https://images.unsplash.com/photo-1527430253228-e93688616381?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dG95JTIwcm9ib3R8ZW58MXwwfHx8MTc5NTg5NzkzMXww&ixlib=rb-4.1.0&q=80&w=1080',
  rubber:
    'https://images.unsplash.com/photo-1627186131254-702e182adb80?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8ZXJhc2VyfGVufDF8MHx8fDE3OTU4Nzg3NzF8MA&ixlib=rb-4.1.0&q=80&w=1080',
  rubbish:
    'https://images.unsplash.com/photo-1562077981-4d7eafd44932?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8cnViYmlzaHxlbnwxfDB8fHwxNzk1OTA4OTk0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  'rubbish dump':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/de6c2163-2be7-4405-bd15-c7c7d2a425bb.webp',
  ruler:
    'https://images.unsplash.com/photo-1529651795107-e5a141e34843?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8cnVsZXJ8ZW58MXwwfHx8MTc5NTg5NDI0NHww&ixlib=rb-4.1.0&q=80&w=1080',
  salad:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c9f53dc6-5b22-4736-a51c-297b37ded841.webp',
  sandwich:
    'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8c2FuZHdpY2h8ZW58MXwwfHx8MTc5NTkyMDA1M3ww&ixlib=rb-4.1.0&q=80&w=1080',
  'santa claus':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b5819fe1-8be7-4597-9078-fba943a5c0b3.webp',
  satellite:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/5dc65466-392e-4095-9d23-11962e77c79b.webp',
  sausage:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/53bd350e-0e6b-4f81-a6c0-14f070fd6f37.webp',
  'school bag':
    'https://images.unsplash.com/photo-1605733513597-a8f8341084e6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8c2Nob29sJTIwYmFnfGVufDF8MHx8fDE3OTU4Nzg3Njl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  science:
    'https://images.unsplash.com/photo-1554475901-4538ddfbccc2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8c2NpZW5jZSUyMGV4cGVyaW1lbnR8ZW58MXwwfHx8MTc5NTg3ODc0Nnww&ixlib=rb-4.1.0&q=80&w=1080',
  'science lab':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/06edcd25-f986-4ee9-b2f0-36985d63d042.webp',
  scientist:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/8c3e0a6f-94b1-4157-afcc-67152ce7cf58.webp',
  scissors:
    'https://images.unsplash.com/photo-1503792501406-2c40da09e1e2?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c2Npc3NvcnN8ZW58MXwwfHx8MTc5NTkwODk4NHww&ixlib=rb-4.1.0&q=80&w=1080',
  screen:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/2bf876bd-299a-4c6d-913d-c4e92abf202a.webp',
  sea: 'https://images.unsplash.com/photo-1468581264429-2548ef9eb732?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8Mnx8c2VhfGVufDF8MHx8fDE3OTU5MDE1OTh8MA&ixlib=rb-4.1.0&q=80&w=1080',
  shark:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4a73661b-d49a-48a4-ac4f-c3c7112a3111.webp',
  sheep:
    'https://images.unsplash.com/photo-1602027438676-ad64751bdbc1?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8NXx8c2hlZXB8ZW58MHwwfHx8MTc5NTMyNjU1OHww&ixlib=rb-4.1.0&q=80&w=1080',
  'shop assistant':
    'https://images.unsplash.com/photo-1556740772-1a741367b93e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c2hvcCUyMGFzc2lzdGFudHxlbnwxfDB8fHwxNzk1ODc3ODg0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  singer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b09c9f27-e0a5-4b21-b782-edd1b132e715.webp',
  skeleton:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/545aa53e-0b50-45b6-a087-c2e22ad033ee.webp',
  sky: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/ce5794a3-fd71-480b-8194-08a64fe829ed.webp',
  sleigh:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/89537196-6f0e-4197-b1c9-883ac63001c0.webp',
  slice:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f38abda9-c319-4e38-82a5-793f378ac79b.webp',
  smartphone:
    'https://images.unsplash.com/photo-1592890288564-76628a30a657?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c21hcnRwaG9uZXxlbnwxfDB8fHwxNzk1ODc4NzQxfDA&ixlib=rb-4.1.0&q=80&w=1080',
  smartwatch:
    'https://images.unsplash.com/photo-1579586337278-3befd40fd17a?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c21hcnR3YXRjaHxlbnwxfDB8fHwxNzk1ODc4NzQ0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  smoke:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/dd1a86bd-ef02-4b86-ab78-8e3d34660ebd.webp',
  snack:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4a203ee1-af32-496a-bb39-aa7d91ba22d0.webp',
  snake:
    'https://images.unsplash.com/photo-1638855370496-1ec25682adbe?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c25ha2V8ZW58MHwwfHx8MTc5NTMyNjU2Mnww&ixlib=rb-4.1.0&q=80&w=1080',
  snow: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/3a439d99-fcc1-48b5-8a39-efb05903fcdb.webp',
  snowflake:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/9beb7624-3177-4c1c-b1a6-a9267b107a40.webp',
  snowman:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4a435799-5e36-4593-8524-c1c31eb7ed4c.webp',
  'solar panel':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e6787539-c41a-45a5-b1c4-525ee23dd251.webp',
  soup: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a72d7fef-67ce-48d0-a3e7-d1e09ce07f38.webp',
  speaker:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a1f7dc9c-df1b-4eb1-b588-51aab378b88c.webp',
  spicy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/ce6adc3f-3d75-49bb-a0b4-76473ac54b9f.webp',
  spider:
    'https://images.unsplash.com/photo-1544717455-4cf7ad978978?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8NHx8c3BpZGVyfGVufDB8MHx8fDE3OTUzMjY1Njl8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'spider web':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/01f93c75-fc07-4d97-ae93-edd85ebe8e0d.webp',
  spring:
    'https://images.unsplash.com/photo-1490750967868-88aa4486c946?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c3ByaW5nJTIwZmxvd2Vyc3xlbnwxfDB8fHwxNzk1OTMxMTEzfDA&ixlib=rb-4.1.0&q=80&w=1080',
  'spring roll':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/fffd87c4-6225-40ac-9572-8c55328910af.webp',
  squirrel:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/3c96ff7b-3b83-484d-bd0b-eb9ba2206c90.webp',
  star: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f643cd4d-a4ae-47d2-b6b2-f1b7da11320d.webp',
  'star lantern':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/c1b42997-682d-4cf9-86f1-94623853d5ca.webp',
  'star@holidays':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/61a4418f-290b-454d-812d-2f746b4bd50a.webp',
  steam:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/dfdaa1a4-5e31-4013-b466-7a2ea3f4fe89.webp',
  stocking:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/942f9c36-abcf-4bc5-9657-b480275d2ead.webp',
  storm:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/008a72a1-d375-44a5-a2cd-643aa37e8dad.webp',
  stormy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e6d4f44d-7515-4d02-a5d7-70ab50bcd308.webp',
  student:
    'https://images.unsplash.com/photo-1571260899304-425eee4c7efc?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c3R1ZGVudHxlbnwxfDB8fHwxNzk1ODk0MjQ1fDA&ixlib=rb-4.1.0&q=80&w=1080',
  summer:
    'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c3VtbWVyfGVufDF8MHx8fDE3OTU5MjM3MzR8MA&ixlib=rb-4.1.0&q=80&w=1080',
  sun: 'https://images.unsplash.com/photo-1594315590298-329f49c8dcb9?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c3VufGVufDF8MHx8fDE3OTU5MDE1OTd8MA&ixlib=rb-4.1.0&q=80&w=1080',
  sunny:
    'https://images.unsplash.com/photo-1525490829609-d166ddb58678?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c3VubnklMjBkYXl8ZW58MXwwfHx8MTc5NTkxMjY3Mnww&ixlib=rb-4.1.0&q=80&w=1080',
  sweet:
    'https://images.unsplash.com/photo-1582058091505-f87a2e55a40f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Y2FuZHl8ZW58MXwwfHx8MTc5NTg5MDU1MXww&ixlib=rb-4.1.0&q=80&w=1080',
  tablet:
    'https://images.unsplash.com/photo-1623126908029-58cb08a2b272?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dGFibGV0JTIwY29tcHV0ZXJ8ZW58MXwwfHx8MTc5NTg3ODc0MXww&ixlib=rb-4.1.0&q=80&w=1080',
  tail: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/b1aa706b-f82f-4f75-92e5-22ce5fd44af1.webp',
  tea: 'https://images.unsplash.com/photo-1571934811356-5cc061b6821f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dGVhfGVufDF8MHx8fDE3OTU5MjM3MjR8MA&ixlib=rb-4.1.0&q=80&w=1080',
  teacher:
    'https://images.unsplash.com/photo-1580894732444-8ecded7900cd?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dGVhY2hlcnxlbnwxfDB8fHwxNzk1ODk0MjQ2fDA&ixlib=rb-4.1.0&q=80&w=1080',
  textbook:
    'https://images.unsplash.com/photo-1591951425600-d09958978584?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dGV4dGJvb2t8ZW58MXwwfHx8MTc5NTg3ODc3Mnww&ixlib=rb-4.1.0&q=80&w=1080',
  thermometer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4420094b-77ef-41db-8364-9affe79a0b10.webp',
  thunder:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/fb3121dc-3428-4a0b-86a2-d4f0fd23ad8f.webp',
  tiger:
    'https://images.unsplash.com/photo-1549480017-d76466a4b7e8?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dGlnZXJ8ZW58MHwwfHx8MTc5NTMyNjU3N3ww&ixlib=rb-4.1.0&q=80&w=1080',
  tomato:
    'https://images.unsplash.com/photo-1607305387299-a3d9611cd469?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dG9tYXRvfGVufDF8MHx8fDE3OTU4OTA1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  tornado:
    'https://images.unsplash.com/photo-1695605117745-ae4e5d85dfb3?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dG9ybmFkb3xlbnwxfDB8fHwxNzk1ODc3ODg3fDA&ixlib=rb-4.1.0&q=80&w=1080',
  tree: 'https://images.unsplash.com/reserve/bOvf94dPRxWu0u3QsPjF_tree.jpg?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dHJlZXxlbnwxfDB8fHwxNzk1ODk0MjMwfDA&ixlib=rb-4.1.0&q=80&w=1080',
  'trick or treat':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/a56a5cb2-5b93-4f66-90ed-536b9d79ec24.webp',
  turtle:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/bfb87218-92e3-4a8a-b1dc-8f7829889539.webp',
  tv: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/fdfa69e4-4788-468f-ab9e-1771d2f79a8c.webp',
  twins:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/d362d380-4ed2-4c2d-b9d7-e55aa7b05c3b.webp',
  type: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e1fccdf3-1bcb-4ea2-942a-8a7f2f035862.webp',
  typhoon:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4a19518d-3dbc-4bdb-be19-272b372ae11e.webp',
  umbrella:
    'https://images.unsplash.com/photo-1519692933481-e162a57d6721?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dW1icmVsbGF8ZW58MXwwfHx8MTc5NTkyMDA1Mnww&ixlib=rb-4.1.0&q=80&w=1080',
  uniform:
    'https://images.unsplash.com/photo-1566827886031-7d0f288f76ed?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8c2Nob29sJTIwdW5pZm9ybXxlbnwxfDB8fHwxNzk1ODc4NzY5fDA&ixlib=rb-4.1.0&q=80&w=1080',
  'usb flash drive':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/be6a11a3-bed4-455f-8582-80f95dabfdac.webp',
  vegetable:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4b685814-a137-4787-879e-8eca3da3c36b.webp',
  vet: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/1c490c81-84a3-4f49-bb1a-2abf8439b447.webp',
  'video call':
    'https://images.unsplash.com/photo-1588196749597-9ff075ee6b5b?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dmlkZW8lMjBjYWxsfGVufDF8MHx8fDE3OTU4Nzc4OTR8MA&ixlib=rb-4.1.0&q=80&w=1080',
  'virtual reality':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/500ba548-c471-4ba0-8c47-5c9fe5f4c3be.webp',
  volunteer:
    'https://images.unsplash.com/photo-1652971876875-05db98fab376?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8dm9sdW50ZWVyc3xlbnwxfDB8fHwxNzk1OTA1MzA0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  waiter:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/aa25174b-981f-4294-aa80-b87b5cb578c8.webp',
  waste:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/6af88be1-fd76-49af-97a7-34f4e759f407.webp',
  water:
    'https://images.unsplash.com/photo-1624948465027-6f9b51067557?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8Z2xhc3MlMjBvZiUyMHdhdGVyfGVufDF8MHx8fDE3OTU4OTA1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080',
  watermelon:
    'https://images.unsplash.com/photo-1563114773-84221bd62daa?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8d2F0ZXJtZWxvbnxlbnwxfDB8fHwxNzk1ODkwNTUyfDA&ixlib=rb-4.1.0&q=80&w=1080',
  wedding:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/831d0281-0230-47e3-bcba-2cfc6e49e845.webp',
  whale:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7e9b8527-d832-41ca-a42f-28c78f12ef5d.webp',
  wind: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4d8d7815-ccdf-4664-acce-af7b50312965.webp',
  'wind turbine':
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/f0bae39c-4712-4298-ad0b-41593910317a.webp',
  windy:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/acb220f3-0650-4cdd-b342-3a86c2860496.webp',
  winter:
    'https://images.unsplash.com/photo-1453306458620-5bbef13a5bca?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8MXx8d2ludGVyJTIwc25vd3xlbnwxfDB8fHwxNzk1OTMxMTE0fDA&ixlib=rb-4.1.0&q=80&w=1080',
  witch:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/5c7365c3-4960-4a02-9879-02623c0f5164.webp',
  wolf: 'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/86c7347f-33bd-4e5b-87f4-774e83f565e0.webp',
  worker:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/e814d61c-d875-4808-a643-41b949b82036.webp',
  wreath:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7df362b2-ba30-427e-a3a4-2e9105c67a92.webp',
  writer:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/4c872133-3e29-47a5-bfdf-7bad65ed846b.webp',
  yoghurt:
    'https://res.cloudinary.com/qoivws2t/image/upload/cards/cmwnaw0sk00002zfcf7wwsyhb/7f84d187-5830-481f-af3f-346c690b1ac8.webp',
  zebra:
    'https://images.unsplash.com/photo-1526095179574-86e545346ae6?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3wxMTQwOTE3fDB8MXxzZWFyY2h8NHx8emVicmF8ZW58MHwwfHx8MTc5NTMyNjU4MXww&ixlib=rb-4.1.0&q=80&w=1080',
};

export function imageFor(term: string, topic: SetTopic): string | null {
  const key = term.trim().toLowerCase();
  return IMAGES[`${key}@${topic}`] ?? IMAGES[key] ?? null;
}
