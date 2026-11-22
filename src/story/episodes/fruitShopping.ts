import type { Episode, Option, SpriteDef } from '../types';

/**
 * 买水果 · Let's Go Shopping!
 * 对应 Power Up Start Smart · Unit 3 Food shopping · Lesson 1 的水果部分。
 * 词汇：apple banana orange grapes watermelon；颜色、数字 1-6；in / on / under。
 * 句型：Where are they? They're ... / What is it? It's ... / How many ... are there? There are ...
 *       ..., please. / Thanks!
 */

const RED = '#e8574d';
const GREEN = '#8cc63f';
const YELLOW = '#ffd23f';
const BLUE = '#5aa9e6';

const PLACES: Option[] = [
  { text: 'in', place: 'in' },
  { text: 'on', place: 'on' },
  { text: 'under', place: 'under' },
];

/** 三个方位词选项，其中 answer 是正确的 */
function places(answer: 'in' | 'on' | 'under'): Option[] {
  return PLACES.map((option) => ({ ...option, correct: option.text === answer }));
}

/** 市场上站在左边的一家人 */
function family(dadArt: string): SpriteDef[] {
  return [
    { id: 'jim', art: 'jim-happy', x: 82, y: 12, h: 250, z: 5, word: 'Jim' },
    { id: 'jenny', art: 'jenny-happy', x: 224, y: 8, h: 240, z: 5, word: 'Jenny' },
    { id: 'dad', art: dadArt, x: 374, y: 16, h: 380, z: 4, word: 'Dad' },
  ];
}

/** 摆在厨房桌面上的一排香蕉，数完以后拢成一把 */
const TABLE_BANANAS = [0, 1, 2, 3, 4, 5].map((i) => ({
  id: `banana-${i + 1}`,
  spreadX: 618 + i * 68,
  bunchX: 630 + i * 22,
}));

export const fruitShopping: Episode = {
  id: 'fruit-shopping',
  title: { en: "Let's Go Shopping!", zh: '买水果' },
  subtitle: 'Unit 3 · Food shopping · Lesson 1',
  artDir: 'art/fruit',

  cast: {
    dad: { name: 'Dad', pitch: 0.75, color: '#6fb4dc' },
    mum: { name: 'Mum', pitch: 1.15, color: '#f2766b' },
    jim: { name: 'Jim', pitch: 1.45, color: '#63b98f' },
    jenny: { name: 'Jenny', pitch: 1.7, color: '#b48be0' },
    keeper: { name: 'Shopkeeper', pitch: 0.6, color: '#e39a4b' },
  },

  list: [
    { id: 'bananas', word: 'bananas', zh: '香蕉', art: 'banana', count: 6 },
    { id: 'grapes', word: 'grapes', zh: '葡萄', art: 'red-grapes' },
    { id: 'apples', word: 'apples', zh: '苹果', art: 'green-apple', count: 4 },
    { id: 'watermelon', word: 'watermelon', zh: '西瓜', art: 'watermelon', count: 1 },
    { id: 'oranges', word: 'oranges', zh: '橙子', art: 'orange', count: 3 },
  ],

  cover: {
    background: 'bg-market.jpg',
    sprites: [
      ...family('dad-happy'),
      { id: 'basket', art: 'basket', x: 505, y: -4, h: 112, z: 6 },
      { id: 'crate-bananas', art: 'crate-bananas', x: 640, y: 246, h: 118 },
      { id: 'crate-oranges', art: 'crate-oranges', x: 792, y: 246, h: 118 },
      { id: 'crate-green', art: 'crate-green-apples', x: 715, y: 74, h: 112 },
      { id: 'crate-red', art: 'crate-red-apples', x: 850, y: 74, h: 112 },
      { id: 'watermelon', art: 'watermelon', x: 1094, y: 138, h: 125 },
    ],
  },

  ending: {
    background: 'bg-kitchen.jpg',
    sprites: [
      { id: 'jim', art: 'jim-happy', x: 100, y: 14, h: 250, word: 'Jim' },
      { id: 'jenny', art: 'jenny-happy', x: 250, y: 8, h: 240, word: 'Jenny' },
      { id: 'dad', art: 'dad-happy', x: 1008, y: 14, h: 380, word: 'Dad' },
      { id: 'mum', art: 'mum-happy', x: 1134, y: 6, h: 400, z: 2, word: 'Mum' },
    ],
    line: { en: 'Well done!', zh: '太棒了！水果都买齐啦' },
  },

  scenes: [
    // ================================================================ 第 1 幕
    {
      id: 'list',
      title: '购物清单',
      background: 'bg-market.jpg',
      sprites: [
        ...family('dad-thinking'),
        { id: 'card-bananas', art: 'banana', x: 566, y: 64, h: 100, z: 6, card: true, hidden: true, word: 'bananas' },
        { id: 'card-grapes', art: 'red-grapes', x: 706, y: 64, h: 100, z: 6, card: true, hidden: true, word: 'grapes' },
        { id: 'card-apples', art: 'green-apple', x: 846, y: 64, h: 100, z: 6, card: true, hidden: true, word: 'apples' },
        { id: 'card-watermelon', art: 'watermelon', x: 986, y: 64, h: 100, z: 6, card: true, hidden: true, word: 'watermelon' },
        { id: 'card-oranges', art: 'orange', x: 1126, y: 64, h: 100, z: 6, card: true, hidden: true, word: 'oranges' },
      ],
      parts: [
        {
          id: 'list',
          steps: [
            {
              kind: 'say',
              line: { who: 'dad', en: "Let's go shopping!", zh: '我们去买东西吧！' },
              tip: '认识这一家人：点一点 Dad、Jim、Jenny 可以听名字。',
            },
            {
              kind: 'say',
              line: { who: 'jenny', en: 'Fruit! Yum, yum!', zh: '水果！好吃，好吃！' },
              tip: '问问小朋友：你喜欢吃什么水果？',
            },
            {
              kind: 'tap',
              guided: true,
              line: { who: 'dad', en: 'Look at my shopping list.', zh: '看看我的购物清单。' },
              enter: {
                show: ['card-bananas', 'card-grapes', 'card-apples', 'card-watermelon', 'card-oranges'],
              },
              prompt: { en: 'Tap the cards!', zh: '把五张卡片都点一遍，听听是什么水果' },
              tip: '每点开一张，带全班跟读两遍。',
              targets: [
                {
                  sprite: 'card-bananas',
                  line: { who: 'dad', en: '*Bananas*! Yellow bananas.', zh: '香蕉！黄色的香蕉。' },
                  effect: { learn: ['bananas'], set: { 'card-bananas': { caption: 'bananas' } } },
                },
                {
                  sprite: 'card-grapes',
                  line: { who: 'dad', en: '*Grapes*! Red grapes.', zh: '葡萄！红色的葡萄。' },
                  effect: { learn: ['grapes'], set: { 'card-grapes': { caption: 'grapes' } } },
                },
                {
                  sprite: 'card-apples',
                  line: { who: 'dad', en: '*Apples*! Green apples.', zh: '苹果！青色的苹果。' },
                  effect: { learn: ['apples'], set: { 'card-apples': { caption: 'apples' } } },
                },
                {
                  sprite: 'card-watermelon',
                  line: { who: 'dad', en: 'A *watermelon*! Green and red.', zh: '西瓜！绿绿的，红红的。' },
                  effect: { learn: ['watermelon'], set: { 'card-watermelon': { caption: 'watermelon' } } },
                },
                {
                  sprite: 'card-oranges',
                  line: { who: 'dad', en: '*Oranges*! Oranges for Mum.', zh: '橙子！给妈妈买的橙子。' },
                  effect: { learn: ['oranges'], set: { 'card-oranges': { caption: 'oranges' } } },
                },
              ],
            },
            {
              kind: 'say',
              line: { who: 'dad', en: "OK! Let's buy some fruit!", zh: '好啦！我们去买水果吧！' },
              enter: { set: { dad: { art: 'dad-happy' } } },
              tip: '全班指着卡片把五种水果再读一遍。左边清单也可以点读。',
            },
          ],
        },
      ],
    },

    // ================================================================ 第 2 幕
    {
      id: 'stall',
      title: '水果摊',
      background: 'bg-market.jpg',
      basket: 'basket',
      anchors: { keeper: 1020 },
      sprites: [
        ...family('dad-thinking'),
        { id: 'basket', art: 'basket', x: 505, y: -4, h: 112, z: 7, word: 'a basket' },
        // 柜台上：青苹果压在香蕉上面，旁边是蓝盒子
        { id: 'crate-bananas', art: 'crate-bananas', x: 640, y: 246, h: 118, z: 2, word: 'bananas' },
        { id: 'crate-green', art: 'crate-green-apples', x: 640, y: 298, h: 118, z: 3, word: 'green apples' },
        { id: 'box', art: 'box-closed', x: 802, y: 244, h: 108, z: 2, word: 'a blue box' },
        { id: 'grapes-red', art: 'red-grapes', x: 772, y: 294, h: 96, z: 4, hidden: true, word: 'red grapes' },
        { id: 'grapes-green', art: 'green-grapes', x: 838, y: 298, h: 96, z: 4, hidden: true, word: 'green grapes' },
        // 摊位前的地上
        { id: 'crate-yellow', art: 'crate-yellow-apples', x: 715, y: 74, h: 112, z: 3, word: 'yellow apples' },
        { id: 'crate-red', art: 'crate-red-apples', x: 845, y: 74, h: 112, z: 3, word: 'red apples' },
        { id: 'crate-oranges', art: 'crate-oranges', x: 972, y: 74, h: 112, z: 3, word: 'oranges' },
        // 小圆桌上
        { id: 'watermelon', art: 'watermelon', x: 1094, y: 138, h: 125, z: 3, word: 'a watermelon' },
      ],
      parts: [
        {
          id: 'hello',
          steps: [
            {
              kind: 'say',
              line: { who: 'keeper', en: 'Hello! Welcome!', zh: '你们好！欢迎光临！' },
              tip: '带全班和老板打招呼：Hello! 画面里的水果都可以点一点听名字。',
            },
          ],
        },

        // ------------------------------------------------------------ 小节 1
        {
          id: 'bananas',
          title: { en: 'Bananas', zh: '买香蕉' },
          art: 'banana',
          steps: [
            {
              kind: 'say',
              line: { who: 'dad', en: 'Six yellow *bananas*, please.', zh: '请给我六根黄香蕉。' },
            },
            {
              kind: 'tap',
              line: { who: 'jenny', en: 'Bananas? Where are they?', zh: '香蕉？它们在哪儿呀？' },
              prompt: { en: 'Find the bananas!', zh: '香蕉藏起来了！点一点摊上的箱子，把它找出来' },
              tip: '先让小朋友猜，再请一位上来点。点到别的箱子会读出它的名字。',
              targets: [
                {
                  sprite: 'crate-green',
                  line: { who: 'jim', en: "They're here!", zh: '在这儿呢！' },
                  effect: { set: { 'crate-green': { y: 372 } } },
                },
              ],
            },
            {
              kind: 'choose',
              who: 'jim',
              line: { who: 'dad', en: 'Where are the bananas?', zh: '香蕉在哪里？' },
              frame: ["They're ", ' the green apples.'],
              zh: '它们在青苹果的下面。',
              options: places('under'),
              tip: '配合手势：in 手放进去，on 手放上面，under 手放下面。',
              effect: { set: { 'crate-green': { x: 585, y: 74 } } },
            },
            {
              kind: 'count',
              line: { who: 'keeper', en: "Six bananas. Let's count!", zh: '六根香蕉。我们一起数！' },
              prompt: { en: 'Count the bananas!', zh: '点一下香蕉箱拿一根，大家一起数到 6' },
              source: 'crate-bananas',
              item: 'banana',
              total: 6,
              doneLine: { who: 'dad', en: 'Six yellow bananas. Thanks!', zh: '六根黄香蕉。谢谢！' },
              effect: { collect: ['bananas'] },
              tip: '每点一下，全班一起大声数：one, two, three…',
            },
          ],
        },

        // ------------------------------------------------------------ 小节 2
        {
          id: 'grapes',
          title: { en: 'Grapes', zh: '买葡萄' },
          art: 'red-grapes',
          steps: [
            {
              kind: 'say',
              line: {
                who: 'dad',
                en: 'Red *grapes* for Jenny. Green *grapes* for Jim.',
                zh: '红葡萄给 Jenny，青葡萄给 Jim。',
              },
              tip: '请小朋友记住：谁要红葡萄？谁要青葡萄？',
            },
            {
              kind: 'tap',
              line: { who: 'jim', en: 'Grapes? Where are they?', zh: '葡萄？它们在哪儿呀？' },
              prompt: { en: 'Find the grapes!', zh: '葡萄藏起来了！点一点摊上的东西，把它找出来' },
              targets: [
                {
                  sprite: 'box',
                  line: { who: 'keeper', en: "They're here!", zh: '在这儿呢！' },
                  effect: {
                    set: { box: { art: 'box-open', h: 118 } },
                    show: ['grapes-red', 'grapes-green'],
                  },
                },
              ],
            },
            {
              kind: 'choose',
              who: 'jenny',
              line: { who: 'dad', en: 'Where are the grapes?', zh: '葡萄在哪里？' },
              frame: ["They're ", ' the blue box.'],
              zh: '它们在蓝盒子的里面。',
              options: places('in'),
            },
            {
              kind: 'choose',
              who: 'jenny',
              line: { who: 'keeper', en: 'Red or green grapes, Jenny?', zh: 'Jenny，要红葡萄还是青葡萄？' },
              frame: ['', ' grapes, please.'],
              zh: '请给我红葡萄。',
              options: [
                { text: 'Red', color: RED, correct: true },
                { text: 'Green', color: GREEN },
                {
                  text: 'Blue',
                  color: BLUE,
                  reply: { who: 'keeper', en: 'Blue grapes? No, no!', zh: '蓝色的葡萄？没有哦！' },
                },
              ],
              effect: { toBasket: ['grapes-red'] },
              tip: '还记得爸爸怎么说的吗？Red grapes for Jenny.',
            },
            {
              kind: 'choose',
              who: 'jim',
              line: { who: 'keeper', en: 'And you, Jim?', zh: 'Jim，你呢？' },
              frame: ['', ' grapes, please.'],
              zh: '请给我青葡萄。',
              options: [
                { text: 'Red', color: RED },
                { text: 'Green', color: GREEN, correct: true },
                { text: 'Yellow', color: YELLOW },
              ],
              effect: { toBasket: ['grapes-green'], collect: ['grapes'] },
            },
          ],
        },

        // ------------------------------------------------------------ 小节 3
        {
          id: 'apples',
          title: { en: 'Apples', zh: '买苹果' },
          art: 'green-apple',
          steps: [
            {
              kind: 'say',
              line: { who: 'dad', en: 'Four *apples*, please.', zh: '请给我四个苹果。' },
            },
            {
              kind: 'choose',
              who: 'dad',
              line: {
                who: 'keeper',
                en: 'Green, yellow or red apples?',
                zh: '要青苹果、黄苹果，还是红苹果？',
              },
              frame: ['', ' apples, please.'],
              zh: '请给我青苹果。',
              options: [
                { text: 'Green', color: GREEN, correct: true },
                {
                  text: 'Yellow',
                  color: YELLOW,
                  reply: { who: 'jim', en: 'No, Dad! Look at the list.', zh: '不对，爸爸！看看清单。' },
                },
                {
                  text: 'Red',
                  color: RED,
                  reply: { who: 'jenny', en: 'No, Dad! Look at the list.', zh: '不对，爸爸！看看清单。' },
                },
              ],
              tip: '看左边的购物清单：上面画的是什么颜色的苹果？',
            },
            {
              kind: 'count',
              line: { who: 'keeper', en: "Four green apples. Let's count!", zh: '四个青苹果。我们一起数！' },
              prompt: { en: 'Count the apples!', zh: '点一下青苹果箱拿一个，大家一起数到 4' },
              source: 'crate-green',
              item: 'green-apple',
              total: 4,
              doneLine: { who: 'dad', en: 'Four green apples. Thanks!', zh: '四个青苹果。谢谢！' },
              effect: { collect: ['apples'] },
            },
          ],
        },

        // ------------------------------------------------------------ 小节 4
        {
          id: 'watermelon',
          title: { en: 'A watermelon', zh: '买西瓜' },
          art: 'watermelon',
          steps: [
            {
              kind: 'choose',
              who: 'dad',
              about: 'watermelon',
              line: { who: 'jenny', en: 'Look, Dad! What is it?', zh: '爸爸，看！这是什么？' },
              frame: ["It's ", '.'],
              zh: '这是一个西瓜。',
              options: [
                { text: 'a banana', art: 'banana' },
                { text: 'a watermelon', art: 'watermelon', correct: true },
                { text: 'an orange', art: 'orange' },
              ],
              tip: '闪星星的就是 Jenny 指的东西。',
            },
            {
              kind: 'say',
              line: { who: 'dad', en: 'One *watermelon*, please.', zh: '请给我一个西瓜。' },
              enter: { toBasket: ['watermelon'], collect: ['watermelon'] },
            },
          ],
        },

        // ------------------------------------------------------------ 小节 5
        {
          id: 'oranges',
          title: { en: 'Oranges', zh: '买橙子' },
          art: 'orange',
          steps: [
            {
              kind: 'say',
              line: { who: 'dad', en: 'Three *oranges* for Mum, please.', zh: '请给我三个橙子，是给妈妈的。' },
            },
            {
              kind: 'count',
              line: { who: 'keeper', en: "Three oranges. Let's count!", zh: '三个橙子。我们一起数！' },
              prompt: { en: 'Count the oranges!', zh: '点一下橙子箱拿一个，大家一起数到 3' },
              source: 'crate-oranges',
              item: 'orange',
              total: 3,
              doneLine: { who: 'dad', en: 'Three oranges. Thanks!', zh: '三个橙子。谢谢！' },
              effect: { collect: ['oranges'] },
            },
          ],
        },

        {
          id: 'goodbye',
          steps: [
            {
              kind: 'say',
              line: { who: 'keeper', en: 'Here you are. Goodbye!', zh: '给你们。再见！' },
              enter: { set: { dad: { art: 'dad-happy' } } },
            },
            {
              kind: 'say',
              line: { who: 'jim', en: 'Thanks! Goodbye!', zh: '谢谢！再见！' },
              tip: '带全班挥手说：Thanks! Goodbye!',
            },
          ],
        },
      ],
    },

    // ================================================================ 第 3 幕
    {
      id: 'home',
      title: '回到家',
      background: 'bg-kitchen.jpg',
      sprites: [
        { id: 'jim', art: 'jim-happy', x: 100, y: 14, h: 250, z: 5, word: 'Jim' },
        { id: 'jenny', art: 'jenny-happy', x: 250, y: 8, h: 240, z: 5, word: 'Jenny' },
        { id: 'mum', art: 'mum-happy', x: 1128, y: 10, h: 400, z: 5, word: 'Mum' },
        { id: 'box', art: 'box-closed', x: 528, y: 350, h: 100, z: 3, word: 'a blue box' },
        ...TABLE_BANANAS.map(
          (banana): SpriteDef => ({
            id: banana.id,
            art: 'banana',
            x: banana.spreadX,
            y: 408,
            h: 72,
            z: 2,
            hidden: true,
            word: 'a banana',
          }),
        ),
        { id: 'watermelon', art: 'watermelon', x: 835, y: 236, h: 112, z: 2, hidden: true, word: 'a watermelon' },
        { id: 'orange-1', art: 'orange', x: 906, y: 408, h: 62, z: 2, hidden: true, word: 'an orange' },
        { id: 'orange-2', art: 'orange', x: 958, y: 408, h: 62, z: 2, hidden: true, word: 'an orange' },
        { id: 'orange-3', art: 'orange', x: 1010, y: 408, h: 62, z: 2, hidden: true, word: 'an orange' },
      ],
      parts: [
        {
          id: 'home',
          steps: [
            {
              kind: 'say',
              line: { who: 'jenny', en: 'Hello, Mum!', zh: '妈妈，你好！' },
              tip: '回到家啦。点一点 Mum 可以听名字。',
            },
            {
              kind: 'tap',
              guided: true,
              line: { who: 'mum', en: "Hello! What's in the blue box?", zh: '你们好！蓝盒子里有什么呀？' },
              prompt: { en: 'Open the box!', zh: '点一下椅子上的蓝盒子，把它打开' },
              tip: '打开之前先让小朋友猜一猜：What’s in the box?',
              targets: [
                {
                  sprite: 'box',
                  line: { who: 'jim', en: '*Bananas*!', zh: '是香蕉！' },
                  effect: {
                    set: { box: { art: 'box-open', h: 110 } },
                    show: TABLE_BANANAS.map((banana) => banana.id),
                  },
                },
              ],
            },
            {
              kind: 'choose',
              who: 'jenny',
              line: { who: 'mum', en: 'How many bananas are there?', zh: '有几根香蕉？' },
              frame: ['There are ', '.'],
              zh: '有六根。',
              options: [
                { text: 'four', digit: 4 },
                { text: 'five', digit: 5 },
                { text: 'six', digit: 6, correct: true },
              ],
              tip: '带全班指着屏幕数：one, two, three… 每根香蕉都可以点。',
              effect: {
                set: Object.fromEntries(
                  TABLE_BANANAS.map((banana) => [banana.id, { x: banana.bunchX }]),
                ),
              },
            },
            {
              kind: 'choose',
              who: 'jim',
              about: 'watermelon',
              line: { who: 'mum', en: 'Where is the watermelon?', zh: '西瓜在哪里？' },
              enter: { show: ['watermelon'] },
              frame: ["It's ", ' the table.'],
              zh: '它在桌子的下面。',
              options: places('under'),
            },
            {
              kind: 'choose',
              who: 'jenny',
              about: 'watermelon',
              line: { who: 'mum', en: 'And now? Where is it?', zh: '现在呢？它在哪里？' },
              enter: { set: { watermelon: { x: 826, y: 404, h: 120 } } },
              frame: ["It's ", ' the table.'],
              zh: '它在桌子的上面。',
              options: places('on'),
              tip: '对比一下：刚才是 under the table，现在是 on the table。',
            },
            {
              kind: 'say',
              line: { who: 'jenny', en: '*Oranges* for you, Mum!', zh: '妈妈，这是给你的橙子！' },
              enter: { show: ['orange-1', 'orange-2', 'orange-3'] },
            },
            {
              kind: 'choose',
              who: 'mum',
              about: 'orange-3',
              line: { who: 'jim', en: 'How many oranges are there?', zh: '有几个橙子？' },
              frame: ['There are ', '.'],
              zh: '有三个。',
              options: [
                { text: 'two', digit: 2 },
                { text: 'three', digit: 3, correct: true },
                { text: 'four', digit: 4 },
              ],
            },
            {
              kind: 'say',
              line: { who: 'mum', en: 'Three oranges! Thanks!', zh: '三个橙子！谢谢！' },
            },
            {
              kind: 'say',
              line: { who: 'jim', en: 'Yum, yum!', zh: '好吃，好吃！' },
              tip: '全班一起说：Yum, yum! 接下来领贴纸。',
            },
          ],
        },
      ],
    },
  ],
};
