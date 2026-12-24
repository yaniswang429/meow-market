// 喵喵夜市一筆逛 — chapters and the 60 snack stickers (one per level). window.MarketData / module.exports
(function (root) {
'use strict';
const CHAPTERS = [
  { n: '士林夜市', mech: 'basic', col: '#e8503a', sub: '一筆逛完每一攤', sky: ['#1b2348', '#3a2f62'] },
  { n: '饒河夜市', mech: 'num', col: '#f39c12', sub: '號碼牌：照順序經過', sky: ['#142a4a', '#2f3f70'] },
  { n: '逢甲夜市', mech: 'arrow', col: '#3a9ad9', sub: '單行道：照箭頭離開', sky: ['#1d1b45', '#40306b'] },
  { n: '台南花園夜市', mech: 'queue', col: '#d94c8a', sub: '排隊攤：要逛兩次', sky: ['#241a40', '#4a2c5e'] },
  { n: '高雄六合夜市', mech: 'bridge', col: '#2fae8e', sub: '天橋：直直穿過去', sky: ['#11283f', '#244b63'] },
  { n: '羅東夜市', mech: 'mix', col: '#8e5bd6', sub: '招牌大混合', sky: ['#1a1636', '#3d2459'] },
];

// t = art template, p = template params, s = 黑糖's one-line review
const SNACKS = [
  // 士林
  { n: '大雞排', t: 'cutlet', p: {}, s: '比我的臉還大！外皮酥到會唱歌。' },
  { n: '珍珠奶茶', t: 'cup', p: { liq: '#c99a6b', pearl: 1, lid: '#f2a1b5' }, s: '珍珠Q到我的鬍鬚都在跳。' },
  { n: '烤香腸', t: 'skewer', p: { k: 'sausage' }, s: '配一顆生蒜？我選擇再來一根。' },
  { n: '蚵仔煎', t: 'plate', p: { k: 'oyster' }, s: '紅紅甜甜的醬，貓咪鑑定合格。' },
  { n: '鹽酥雞', t: 'bag', p: { k: 'popcorn' }, s: '九層塔炸到酥酥的，香到隔壁攤。' },
  { n: '地瓜球', t: 'bag', p: { k: 'balls', c: '#f2b33d' }, s: '外酥內空，一口一顆停不下來。' },
  { n: '大餅包小餅', t: 'bun', p: { k: 'wrap' }, s: '餅裡有餅，像貓窩裡還有小貓窩。' },
  { n: '芒果冰', t: 'ice', p: { k: 'mango' }, s: '黃澄澄一大碗，冰到耳朵豎起來。' },
  { n: '生煎包', t: 'bun', p: { k: 'shengjian' }, s: '底部焦脆，小心湯汁噴到鬍子。' },
  { n: '射氣球', t: 'game', p: { k: 'balloon' }, s: '砰！我的肉球超準的好嗎。' },
  // 饒河
  { n: '胡椒餅', t: 'bun', p: { k: 'pepper' }, s: '剛出爐超燙，貓舌頭要先吹三下。' },
  { n: '藥燉排骨', t: 'bowl', p: { k: 'herb' }, s: '冬天一碗，全身暖呼呼。' },
  { n: '麻辣臭豆腐', t: 'plate', p: { k: 'tofu' }, s: '聞起來臭臭，吃起來香香，好神奇。' },
  { n: '糖葫蘆', t: 'skewer', p: { k: 'tanghulu' }, s: '亮晶晶的糖殼，像寶石一樣。' },
  { n: '紅豆餅', t: 'cake', p: { k: 'wheel' }, s: '紅豆餡滿到邊邊，良心攤位。' },
  { n: '甘蔗汁', t: 'cup', p: { liq: '#cfd98a', lid: '#7cc36b', ice: 1 }, s: '清甜解渴，逛到一半最需要。' },
  { n: '烤玉米', t: 'corn', p: {}, s: '刷滿醬汁，一排一排啃最過癮。' },
  { n: '酸梅湯', t: 'cup', p: { liq: '#8a3b2b', lid: '#c0392b', ice: 1 }, s: '酸酸甜甜，吃完炸物剛剛好。' },
  { n: '蚵仔麵線', t: 'bowl', p: { k: 'misua' }, s: '滑溜溜的麵線，加點香菜更讚。' },
  { n: '撈金魚', t: 'game', p: { k: 'fish' }, s: '我、我只是看看，絕對沒有要吃。' },
  // 逢甲
  { n: '大腸包小腸', t: 'plate', p: { k: 'hotdog' }, s: '米腸夾香腸，台灣熱狗堡。' },
  { n: '烤魷魚', t: 'skewer', p: { k: 'squid' }, s: '有嚼勁的大魷魚，海的味道。' },
  { n: '雞蛋糕', t: 'cake', p: { k: 'egg' }, s: '小貓造型的最可愛，捨不得吃。' },
  { n: '檸檬愛玉', t: 'cup', p: { liq: '#f3e27a', lid: '#f1c40f', aiyu: 1, lemon: 1 }, s: '透明愛玉滑進喉嚨，好清爽。' },
  { n: '炸雞翅', t: 'bag', p: { k: 'wing' }, s: '翅膀炸得金黃，啃到只剩骨頭。' },
  { n: '章魚燒', t: 'plate', p: { k: 'takoyaki' }, s: '柴魚片在上面跳舞耶！' },
  { n: '蔥油餅', t: 'bun', p: { k: 'scallion' }, s: '加蛋加起司，層層酥香。' },
  { n: '冬瓜茶', t: 'cup', p: { liq: '#b07a3a', lid: '#e67e22', ice: 1 }, s: '古早味的甜，阿嬤也愛喝。' },
  { n: '起司馬鈴薯', t: 'plate', p: { k: 'potato' }, s: '起司牽絲牽到我的尾巴。' },
  { n: '套圈圈', t: 'game', p: { k: 'ring' }, s: '套中了招財貓！今天手氣好。' },
  // 花園
  { n: '魯肉飯', t: 'bowl', p: { k: 'rice' }, s: '肥瘦剛好，醬汁淋滿整碗。' },
  { n: '牛肉湯', t: 'bowl', p: { k: 'beef' }, s: '粉嫩牛肉片，熱湯一沖就熟。' },
  { n: '蝦捲', t: 'plate', p: { k: 'shrimp' }, s: '一口咬下全是蝦，配哇沙米。' },
  { n: '豆花', t: 'bowl', p: { k: 'douhua' }, s: '嫩到用舌頭就能抿開。' },
  { n: '棺材板', t: 'plate', p: { k: 'coffin' }, s: '酥炸吐司裝滿濃湯餡，好有創意。' },
  { n: '古早味紅茶', t: 'cup', p: { liq: '#a5512a', lid: '#d35400', ice: 1 }, s: '一大杯才銅板價，喝到飽。' },
  { n: '碗粿', t: 'bowl', p: { k: 'wagui' }, s: '軟Q的米香，淋上甜醬油。' },
  { n: '芋圓', t: 'bowl', p: { k: 'taro' }, s: '紫的黃的白的，一碗彩色Q球。' },
  { n: '烤小卷', t: 'skewer', p: { k: 'squidlet' }, s: '小小一隻一隻，越嚼越香。' },
  { n: '彈珠台', t: 'game', p: { k: 'pachinko' }, s: '叮叮噹噹，彈珠滾進大獎洞！' },
  // 六合
  { n: '木瓜牛奶', t: 'cup', p: { liq: '#f5b77a', lid: '#ff8c42' }, s: '濃濃奶香，喝完嘴巴一圈白鬍子。' },
  { n: '海產粥', t: 'bowl', p: { k: 'congee' }, s: '蝦子蛤蜊滿滿，鮮到心裡。' },
  { n: '鹹水雞', t: 'bowl', p: { k: 'saltchicken' }, s: '涼拌一大袋，清爽不油膩。' },
  { n: '烤肉串', t: 'skewer', p: { k: 'meat' }, s: '一串接一串，炭火香氣十足。' },
  { n: '杏仁茶', t: 'cup', p: { liq: '#efe2c8', lid: '#c8a97e', hot: 1 }, s: '熱熱一杯，配油條剛剛好。' },
  { n: '夜市牛排', t: 'plate', p: { k: 'steak' }, s: '鐵板滋滋作響，蛋要半熟的！' },
  { n: '炸湯圓', t: 'bag', p: { k: 'balls', c: '#f6dca0', sesame: 1 }, s: '外脆內軟，裡面是芝麻餡。' },
  { n: '滷味', t: 'bowl', p: { k: 'luwei' }, s: '自己夾自己挑，我全都要。' },
  { n: '花生捲冰淇淋', t: 'ice', p: { k: 'roll' }, s: '花生糖粉加香菜，意外地好吃。' },
  { n: '夾娃娃', t: 'game', p: { k: 'claw' }, s: '夾到一隻橘貓娃娃，好像我朋友。' },
  // 羅東
  { n: '卜肉', t: 'plate', p: { k: 'bourou' }, s: '酥炸豬肉條，宜蘭人的驕傲。' },
  { n: '羊肉羹', t: 'bowl', p: { k: 'geng' }, s: '濃稠羹湯配九層塔，香！' },
  { n: '三星蔥餅', t: 'bun', p: { k: 'congbing' }, s: '蔥多到滿出來，咬下去好甜。' },
  { n: '包心粉圓', t: 'bowl', p: { k: 'fenyuan' }, s: '一顆粉圓裡包著甜甜的餡。' },
  { n: '龍鳳腿', t: 'skewer', p: { k: 'drumstick' }, s: '長得像雞腿，其實是肉捲喔。' },
  { n: '棉花糖', t: 'ice', p: { k: 'cotton' }, s: '像雲朵一樣，舔一下就化了。' },
  { n: '烤麻糬', t: 'skewer', p: { k: 'mochi' }, s: '烤到膨膨的，拉得好長好長。' },
  { n: '糖炒栗子', t: 'bag', p: { k: 'chestnut' }, s: '剝殼剝到肉球黑黑的，值得。' },
  { n: '爆米花', t: 'bag', p: { k: 'popcorn2' }, s: '焦糖口味，抱著邊走邊吃。' },
  { n: '黑糖剉冰', t: 'ice', p: { k: 'brownsugar' }, s: '跟我同名的冰！夜市最後一站。' },
];

const API = { CHAPTERS, SNACKS };
if (typeof module !== 'undefined') module.exports = API; else root.MarketData = API;
})(typeof window !== 'undefined' ? window : globalThis);
