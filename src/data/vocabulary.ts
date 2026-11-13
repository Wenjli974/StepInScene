import { Word } from '@/types';

export const vocabulary: Word[] = [
  {
    id: 'motorway',
    english: 'motorway',
    chinese: '高速公路',
    phonetic: '/ˈməʊtəweɪ/',
    category: 'place',
  },
  {
    id: 'taxi',
    english: 'taxi',
    chinese: '出租车',
    phonetic: '/ˈtæksi/',
    category: 'transport',
  },
  {
    id: 'traffic',
    english: 'traffic',
    chinese: '交通/车流',
    phonetic: '/ˈtræfɪk/',
    category: 'transport',
  },
  {
    id: 'ambulance',
    english: 'ambulance',
    chinese: '救护车',
    phonetic: '/ˈæmbjələns/',
    category: 'transport',
  },
  {
    id: 'bicycle',
    english: 'bicycle',
    chinese: '自行车',
    phonetic: '/ˈbaɪsɪkl/',
    category: 'transport',
  },
  {
    id: 'railway',
    english: 'railway',
    chinese: '铁路',
    phonetic: '/ˈreɪlweɪ/',
    category: 'place',
  },
  {
    id: 'passengers',
    english: 'passengers',
    chinese: '乘客',
    phonetic: '/ˈpæsɪndʒəz/',
    category: 'people',
  },
  {
    id: 'platform',
    english: 'platform',
    chinese: '站台',
    phonetic: '/ˈplætfɔːm/',
    category: 'place',
  },
];

export const getWordById = (id: string): Word | undefined => {
  return vocabulary.find(word => word.id === id);
};

export const getWordsByCategory = (category: Word['category']): Word[] => {
  return vocabulary.filter(word => word.category === category);
};
