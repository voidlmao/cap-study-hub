/* Term practice is a small, curated subset, not a school coverage claim. */
topics.machines=['physics','槓桿與滑輪'];
questions.push(
 {id:'term-v1-lever-1',topic:'machines',level:1,category:1,prompt:'支點兩邊的力都垂直於槓桿。重物重 60 N，離支點 20 cm。另一邊施力點離支點 60 cm。忽略桿重，至少要施多少力，才能讓水平槓桿維持平衡？',choices:['10 N','20 N','60 N','180 N'],answer:1,hints:['兩邊各用「力 × 力臂」算力矩。','平衡時，兩邊的力矩大小相同。'],explain:'設施力為 F。平衡時 60 N × 20 cm＝F × 60 cm，因此 F＝20 N。施力臂是抗力臂的三倍，所需施力是重物重量的三分之一。'},
 {id:'term-v1-lever-2',topic:'machines',level:2,category:0,prompt:'使用同一根撬棒撬起同一個重物，抗力臂不變。如果把手移到離支點更遠的位置，而且施力方向仍垂直於撬棒，所需的力會怎麼變？',choices:['變小','變大','不變','變成重物重量的兩倍'],answer:0,hints:['重物造成的力矩沒有改變。','施力點離支點愈遠，施力臂愈長。'],explain:'要抵住同樣的抗力力矩，只要增加施力臂，就能減少所需施力。'},
 {id:'term-v1-pulley-1',topic:'machines',level:1,category:0,prompt:'用一個理想定滑輪等速提升重 40 N 的物體。忽略摩擦和繩重，手要向下拉多少力？',choices:['10 N','20 N','40 N','80 N'],answer:2,hints:['定滑輪能把拉繩的方向從向上變成向下。','看物體由幾段繩子直接承重。'],explain:'單一定滑輪只改變施力方向，不省力。物體由一段繩承重，等速時張力等於物體重量，所以手要拉 40 N。'},
 {id:'term-v1-pulley-2',topic:'machines',level:2,category:1,prompt:'一個理想動滑輪由兩段一樣緊的繩子向上承重。忽略滑輪自重及摩擦，若要把 80 N 的重物等速抬高 0.5 m，繩端要拉多少力、移動多遠？',choices:['40 N、0.5 m','80 N、0.5 m','80 N、1 m','40 N、1 m'],answer:3,hints:['兩段繩子的張力加起來等於重物重量。','重物上升 0.5 m 時，兩段承重繩各縮短 0.5 m。'],explain:'每段張力為 80 ÷ 2＝40 N，所以拉力是 40 N。繩端須收回兩段共 1 m 的繩長。省力但更費距離，理想狀況下不省功。'}
);
const termSets={
 'math-circle':{subject:'數學',title:'圓周角、弦心距與切線',ids:['original-1','original-4','practice-v2-1','original-2']},
 'math-similarity':{subject:'數學',title:'相似形與比例線段',ids:['original-6','original-7','cap115-math-21']},
 'science-work':{subject:'理化',title:'功、功率與力學能',ids:['original-8','original-12','original-14','original-11']},
 'science-machines':{subject:'理化',title:'簡單機械：槓桿與滑輪',ids:['term-v1-lever-1','term-v1-pulley-1','term-v1-lever-2','term-v1-pulley-2']},
 'chinese-readings':{subject:'國文',title:'國文第 4～6 課',ids:['practice-v2-24','practice-v2-29','practice-v2-32','practice-v2-31']},
 'chinese-l4':{subject:'國文',title:'第 4 課｜黃州突圍',ids:['practice-v2-24','practice-v2-25','practice-v2-26','practice-v2-27']},
 'chinese-l5':{subject:'國文',title:'第 5 課｜與宋元思書',ids:['practice-v2-28','practice-v2-29','practice-v2-30','practice-v2-31']},
 'chinese-l6':{subject:'國文',title:'第 6 課｜一家手語餐廳的誕生',ids:['practice-v2-32','practice-v2-33','practice-v2-34','practice-v2-35']}
};
