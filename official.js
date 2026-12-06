const officialSources={
 math:'papers/111-math.pdf',
 description:'https://cap.rcpet.edu.tw/exam/111/111exam.html'
};
questions.unshift(
 {id:'cap111-math13',topic:'chord',level:2,official:'111 年會考・數學第 13 題',source:officialSources.math,image:'math111-13',alt:'官方圖四。A、C、B 依序位於弦上，O 為圓心。',prompt:'如圖（四），AB 為圓 O 的一弦，且 C 點在 AB 上。若 AC＝6，BC＝2，AB 的弦心距為 3，則 OC 的長度為何？',choices:['3','4','$\\sqrt{11}$','$\\sqrt{13}$'],answer:3,category:2,hints:['從圓心 O 向弦 AB 作垂線，垂足設為 M。','AB＝8，M 是 AB 的中點。先算 MC，再用直角三角形 OMC。'],explain:'垂線平分弦，$AM=\\frac{6+2}{2}=4$。因此 $MC=AC-AM=6-4=2$。已知 $OM=3$，由畢氏定理，$OC=\\sqrt{3^2+2^2}=\\sqrt{13}$。'},
 {id:'cap111-sci2',topic:'conserve',level:1,official:'111 年會考・自然第 2 題',source:officialSources.description,prompt:'成熟的蓮霧會自然從樹上掉落到地面，蓮霧在掉落的過程中，其速率逐漸增加。上述現象是下列何種能量減少而轉換成其他形式的能量所造成的？',choices:['動能','熱能','重力位能','彈力（性）位能'],answer:2,category:0,hints:['比較落下前後離地的高度。','速率增加會讓動能增加，回頭找隨高度減少的能量。'],explain:'下降的蓮霧高度減少，所以重力位能 $E_p=mgh$ 下降。速率增加表示動能增加。忽略空氣阻力時，重力位能減少量等於動能增加量。'},
 {id:'cap111-social41',topic:'history',level:3,official:'111 年會考・社會第 41 題',source:officialSources.description,image:'social111-41',alt:'官方圖二十一，日本繪製的第二次世界大戰形勢圖，以三種圖例表示關係。',prompt:'圖（二十一）是日本繪製的第二次世界大戰形勢圖，三種圖例代表與日本三種不同關係。從圖中標示的圖例，可得知這是 1941 年底太平洋戰爭爆發後的世界形勢，最主要的判斷依據應為下列何者？',choices:['英國和德國使用不同圖例','英國和美國使用相同圖例','朝鮮和日本使用相同圖例','德國和日本使用相同圖例'],answer:1,category:2,hints:['找出珍珠港事件前後，與日本交戰關係有明顯變化的國家。','比對美國和英國在圖上的圖例。'],explain:'1941 年 12 月日本攻擊珍珠港後，美國對日宣戰。圖中英國與美國同樣列為日本的交戰方，反映這個時間轉折。'},
 {id:'cap111-sci20',topic:'geography',level:2,official:'111 年會考・自然第 20 題',source:officialSources.description,image:'science111-20',alt:'官方圖七，臺北與恆春各月平均氣溫的折線及平均降雨量的柱狀圖。',prompt:'圖（七）是近 30 年臺北和恆春不同月的平均氣溫（折線圖）與平均降雨量（柱狀圖）情形。根據圖中數據所做的推論，下列何者最不合理？',choices:['恆春的晝夜溫差較臺北小，約為 7°C','臺北的每月平均降雨量都超過 50 mm','相較於臺北，恆春大部分的降雨集中在 5～10 月','臺北不同月的平均氣溫變化較恆春大，約為 13°C'],answer:0,category:2,hints:['注意「不同月」和「同一天內」的資料有何差別。','由月平均溫度可以推算跨月差距。要看晝夜溫差，還需要日內量測。'],explain:'圖中的折線呈現月平均氣溫，只能比較月份間的變化。判斷晝夜溫差需要同一天內的氣溫資料，例如當日最高、最低氣溫。'}
);
