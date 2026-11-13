import { FillBlankQuestion, GuessWordQuestion } from '@/types';

export const fillBlankQuestions: FillBlankQuestion[] = [
  {
    id: 'fb_1',
    sentence: "I see a [____] on the road.",
    answer: 'taxi',
    hint: 'A yellow car you can hire 🚕',
    wordId: 'taxi',
  },
  {
    id: 'fb_2',
    sentence: "There's lots of [____] on the motorway.",
    answer: 'traffic',
    hint: 'Many cars and lorries together',
    wordId: 'traffic',
  },
  {
    id: 'fb_3',
    sentence: "The [____] are waiting on the platform.",
    answer: 'passengers',
    hint: 'People who travel 👥',
    wordId: 'passengers',
  },
  {
    id: 'fb_4',
    sentence: "There's my train at the [____] station.",
    answer: 'railway',
    hint: 'Where trains run 🚂',
    wordId: 'railway',
  },
  {
    id: 'fb_5',
    sentence: "I see an [____] with flashing lights.",
    answer: 'ambulance',
    hint: 'Takes sick people to hospital 🚑',
    wordId: 'ambulance',
  },
  {
    id: 'fb_6',
    sentence: "She rides a [____] to school every day.",
    answer: 'bicycle',
    hint: 'Has two wheels 🚲',
    wordId: 'bicycle',
  },
  {
    id: 'fb_7',
    sentence: "We're in the car on the [____].",
    answer: 'motorway',
    hint: 'A big road for fast cars 🛣️',
    wordId: 'motorway',
  },
  {
    id: 'fb_8',
    sentence: "Wait for the train on the [____].",
    answer: 'platform',
    hint: 'Where you stand at a station',
    wordId: 'platform',
  },
];

export const guessWordQuestions: GuessWordQuestion[] = [
  {
    id: 'gw_1',
    description: "It's when there are a lot of cars and lorries on the road.",
    descriptionCn: '当路上有很多汽车和卡车的时候。',
    answer: 'traffic',
    acceptableAnswers: ['traffic', 'the traffic', 'traffics'],
    wordId: 'traffic',
  },
  {
    id: 'gw_2',
    description: "It's a yellow car that you can pay to take you somewhere.",
    descriptionCn: '这是一种你可以付钱让它载你去某个地方的黄色汽车。',
    answer: 'taxi',
    acceptableAnswers: ['taxi', 'a taxi', 'the taxi', 'cab'],
    wordId: 'taxi',
  },
  {
    id: 'gw_3',
    description: "It's a vehicle with flashing lights that takes sick people to hospital.",
    descriptionCn: '这是一种带有闪烁灯光的车辆，把病人送到医院。',
    answer: 'ambulance',
    acceptableAnswers: ['ambulance', 'an ambulance', 'the ambulance'],
    wordId: 'ambulance',
  },
  {
    id: 'gw_4',
    description: "It's the place where you wait for a train.",
    descriptionCn: '这是你等火车的地方。',
    answer: 'platform',
    acceptableAnswers: ['platform', 'the platform', 'a platform'],
    wordId: 'platform',
  },
  {
    id: 'gw_5',
    description: "It has two wheels and you use your legs to make it move.",
    descriptionCn: '它有两个轮子，你用腿来让它移动。',
    answer: 'bicycle',
    acceptableAnswers: ['bicycle', 'a bicycle', 'the bicycle', 'bike', 'a bike'],
    wordId: 'bicycle',
  },
  {
    id: 'gw_6',
    description: "It's a big road where cars can drive very fast.",
    descriptionCn: '这是一条很大的路，汽车可以开得很快。',
    answer: 'motorway',
    acceptableAnswers: ['motorway', 'the motorway', 'a motorway', 'highway'],
    wordId: 'motorway',
  },
  {
    id: 'gw_7',
    description: "These are people who travel on a bus, train, or plane.",
    descriptionCn: '这些是乘坐公交车、火车或飞机旅行的人。',
    answer: 'passengers',
    acceptableAnswers: ['passengers', 'the passengers', 'passenger'],
    wordId: 'passengers',
  },
  {
    id: 'gw_8',
    description: "Trains run on this. It's made of metal tracks.",
    descriptionCn: '火车在上面跑。它由金属轨道组成。',
    answer: 'railway',
    acceptableAnswers: ['railway', 'the railway', 'a railway', 'railroad'],
    wordId: 'railway',
  },
];

export const getRandomFillBlank = (excludeIds: string[] = []): FillBlankQuestion | null => {
  const available = fillBlankQuestions.filter(q => !excludeIds.includes(q.id));
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
};

export const getRandomGuessWord = (excludeIds: string[] = []): GuessWordQuestion | null => {
  const available = guessWordQuestions.filter(q => !excludeIds.includes(q.id));
  if (available.length === 0) return null;
  return available[Math.floor(Math.random() * available.length)];
};
