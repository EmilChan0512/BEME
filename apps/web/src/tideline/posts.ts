import beacon from './assets/beacon.webp';
import workbench from './assets/workbench.webp';
import workshop from './assets/workshop.webp';

type PostMeta = {
  id: string;
  author: { name: string; role: string; avatar: 'bird' | 'workshop' | 'radio' };
  time: string;
  title: string;
  caption: string;
  likes: number;
  image: string;
};

export type ImagePostData = PostMeta & {
  type: 'image';
  alt: string;
};

export type TextPostData = PostMeta & {
  type: 'text';
  subject: string;
  deck: string;
};

export type Post = ImagePostData | TextPostData;

export const posts: readonly Post[] = [
  {
    id: 'bench',
    type: 'image',
    author: { name: '阿砂', role: '器材组', avatar: 'bird' },
    time: '09:18',
    title: '早班的工具箱',
    caption: '出发前把绳索、罗盘和备件放回原位。窗台的小客人来得比我们还早。',
    likes: 28,
    image: workbench,
    alt: '晨光下，一只橙色小鸟停在黄色工具箱边，桌面上散放着罗盘、海图和缆绳。',
  },
  {
    id: 'deck',
    type: 'text',
    author: { name: '设备值班室', role: '站务', avatar: 'workshop' },
    time: '08:42',
    title: '三号甲板设备例检',
    caption: '下午两点开始巡检。借用过便携电源的同事，请在午休前归还至工具台。',
    likes: 16,
    image: workshop,
    subject: 'Workshop briefing',
    deck: 'DECK 03',
  },
  {
    id: 'beacon',
    type: 'image',
    author: { name: '北汐', role: '观测组', avatar: 'radio' },
    time: '06:05',
    title: '雾里的北岬信标',
    caption: '返航时雾还没散。北岬的灯每隔十二秒亮一次，刚好够拍下这一张。',
    likes: 41,
    image: beacon,
    alt: '深蓝色晨雾笼罩着海上的玄武岩岛，岛上的红白信标亮着一盏暖光。',
  },
];
