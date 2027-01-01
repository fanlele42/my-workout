// 分组标题依次指定主肌群、器械、负重模式、次要肌群。组代码与行号为永久 ID，新增动作只在组尾追加。
import {initial} from './muscles.mjs'
const data=`
#ca 胸 固定器械 2 肱三头 肩
器械胸推|Machine Chest Press|胸推,坐姿推胸
器械上斜胸推|Incline Machine Chest Press
器械下斜胸推|Decline Machine Chest Press
单臂器械胸推|Single-arm Machine Chest Press
#cb 胸 固定器械 2 肩
蝴蝶机夹胸|Pec Deck Fly|蝴蝶夹胸
#cc 胸 哑铃 1 肩 肱三头
哑铃卧推|Dumbbell Bench Press|DB bench
上斜哑铃卧推|Incline Dumbbell Bench Press
下斜哑铃卧推|Decline Dumbbell Bench Press
哑铃地板卧推|Dumbbell Floor Press
哑铃对握挤压卧推|Dumbbell Squeeze Press
单臂哑铃卧推|Single-arm Dumbbell Bench Press
#cd 胸 哑铃 1 肩
哑铃飞鸟|Dumbbell Fly
上斜哑铃飞鸟|Incline Dumbbell Fly
下斜哑铃飞鸟|Decline Dumbbell Fly
#ce 胸 杠铃 0 肩 肱三头
杠铃卧推|Barbell Bench Press|平板卧推
上斜杠铃卧推|Incline Barbell Bench Press
下斜杠铃卧推|Decline Barbell Bench Press
杠铃地板卧推|Barbell Floor Press
暂停卧推|Paused Bench Press
#cf 胸 史密斯机 7 肩 肱三头
史密斯机卧推|Smith Machine Bench Press|导轨卧推
史密斯机上斜卧推|Smith Machine Incline Bench Press
史密斯机下斜卧推|Smith Machine Decline Bench Press
#cg 胸 绳索 1 肩
绳索夹胸|Cable Crossover
高位绳索夹胸|High to Low Cable Fly
低位绳索夹胸|Low to High Cable Fly
仰卧绳索飞鸟|Lying Cable Fly
站姿绳索推胸|Standing Cable Chest Press
#ch 胸 自重 3 肩 肱三头
俯卧撑|Push-up
上斜俯卧撑|Incline Push-up
下斜俯卧撑|Decline Push-up
跪姿俯卧撑|Knee Push-up
宽距俯卧撑|Wide Push-up
弓箭手俯卧撑|Archer Push-up
双杠臂屈伸|Dip|双杠撑
#ci 胸 负重带 4 肱三头
负重双杠臂屈伸|Weighted Dip
负重俯卧撑|Weighted Push-up
#ba 背 辅助器械 5 肱二头
助力反握引体|Assisted Chin-up|辅助反握引体向上
助力正握引体|Assisted Pull-up|辅助引体向上
助力对握引体|Assisted Neutral Grip Pull-up
#bb 背 自重 3 肱二头
正握引体向上|Pull-up
反握引体向上|Chin-up
对握引体向上|Neutral Grip Pull-up
宽握引体向上|Wide Grip Pull-up
反向划船|Inverted Row|澳式引体
吊环划船|Ring Row
肩胛引体|Scapular Pull-up
#bc 背 负重带 4 肱二头
负重引体向上|Weighted Pull-up
负重反握引体|Weighted Chin-up
#bd 背 绳索 2 肱二头
高位下拉|Lat Pulldown
宽握高位下拉|Wide Grip Lat Pulldown
反握高位下拉|Reverse Grip Lat Pulldown
窄距对握下拉|Close Neutral Grip Pulldown
单臂高位下拉|Single-arm Lat Pulldown
坐姿绳索划船|Seated Cable Row
宽握坐姿划船|Wide Grip Cable Row
单臂绳索划船|Single-arm Cable Row
站姿绳索划船|Standing Cable Row
#be 背 绳索 2 肱三头
直臂下压|Straight-arm Pulldown
跪姿绳索直臂下拉|Kneeling Cable Pullover
#bf 背 杠铃 0 肱二头 肩
杠铃俯身划船|Barbell Bent-over Row
反握杠铃划船|Underhand Barbell Row
潘德雷划船|Pendlay Row
T 杠划船|T-bar Row
海豹划船|Seal Row
#bg 背 哑铃 1 肱二头 肩
单臂哑铃划船|One-arm Dumbbell Row
俯身双哑铃划船|Bent-over Dumbbell Row
上斜凳哑铃划船|Chest Supported Dumbbell Row
哑铃叛逆划船|Renegade Row
#bh 背 固定器械 2 肱二头
器械坐姿划船|Machine Seated Row
器械高位划船|Machine High Row
器械低位划船|Machine Low Row
器械下拉|Machine Lat Pulldown
#bi 背 自重 3 臀
背伸|Back Extension|山羊挺身
俯卧超人挺身|Superman
#bj 背 哑铃 0 胸
哑铃仰卧上拉|Dumbbell Pullover
#bk 背 杠铃 0 前臂
杠铃耸肩|Barbell Shrug
架上硬拉|Rack Pull
#bl 背 哑铃 1 前臂
哑铃耸肩|Dumbbell Shrug
#sa 肩 绳索 2 背
单臂绳索 Y 字举|Single-arm Cable Y-Raise|Y字,Y raise
绳索面拉|Cable Face Pull
绳索侧平举|Cable Lateral Raise
绳索前平举|Cable Front Raise
绳索直立划船|Cable Upright Row
绳索外旋|Cable External Rotation
绳索内旋|Cable Internal Rotation
#sb 肩 固定器械 2 背
反向蝴蝶机|Reverse Pec Deck|后束,反向飞鸟
器械侧平举|Machine Lateral Raise
#sc 肩 哑铃 1 肱三头
哑铃肩推|Dumbbell Shoulder Press|哑铃推举
阿诺德推举|Arnold Press
站姿哑铃肩推|Standing Dumbbell Press
单臂哑铃推举|Single-arm Dumbbell Press
#sd 肩 哑铃 1 背
哑铃侧平举|Dumbbell Lateral Raise
坐姿哑铃侧平举|Seated Dumbbell Lateral Raise
哑铃前平举|Dumbbell Front Raise
哑铃俯身反向飞鸟|Bent-over Dumbbell Reverse Fly
上斜凳反向飞鸟|Incline Reverse Fly
俯卧哑铃 Y 字举|Prone Dumbbell Y-Raise
哑铃直立划船|Dumbbell Upright Row
侧卧哑铃外旋|Side-lying Dumbbell External Rotation
#se 肩 杠铃 0 肱三头
杠铃站姿推举|Overhead Press|OHP
杠铃坐姿推举|Seated Barbell Press
借力推举|Push Press
Z 字推举|Z Press
地雷管推举|Landmine Press
#sf 肩 固定器械 2 肱三头
器械肩推|Machine Shoulder Press
#sg 肩 史密斯机 7 肱三头
史密斯机肩推|Smith Machine Shoulder Press
#sh 肩 自重 3 肱三头
折刀俯卧撑|Pike Push-up
倒立俯卧撑|Handstand Push-up
#la 腿 固定器械 2 臀
腿举|Leg Press|倒蹬
水平腿举|Horizontal Leg Press
单腿腿举|Single-leg Press
哈克深蹲|Hack Squat
摆动式深蹲|Pendulum Squat
腰带深蹲|Belt Squat
#lb 腿 固定器械 2
腿屈伸|Leg Extension
单腿腿屈伸|Single-leg Extension
坐姿腿弯举|Seated Leg Curl
俯卧腿弯举|Lying Leg Curl
站姿腿弯举|Standing Leg Curl
器械髋内收|Machine Hip Adduction
#lc 腿 杠铃 0 臀 核心
杠铃深蹲|Barbell Back Squat|后蹲
杠铃前蹲|Front Squat
箱式深蹲|Box Squat
泽奇深蹲|Zercher Squat
过顶深蹲|Overhead Squat
暂停深蹲|Pause Squat
杠铃分腿蹲|Barbell Split Squat
杠铃弓步蹲|Barbell Lunge
杠铃罗马尼亚硬拉|Barbell Romanian Deadlift|RDL
直腿硬拉|Stiff-leg Deadlift
杠铃早安式|Barbell Good Morning
#ld 腿 哑铃 1 臀
保加利亚分腿蹲|Bulgarian Split Squat|保加利亚蹲
哑铃弓步蹲|Dumbbell Lunge
哑铃反向弓步蹲|Dumbbell Reverse Lunge
哑铃行走弓步|Walking Dumbbell Lunge
哑铃侧弓步|Dumbbell Lateral Lunge
哑铃深蹲|Dumbbell Squat
哑铃登阶|Dumbbell Step-up
哑铃罗马尼亚硬拉|Dumbbell Romanian Deadlift
单腿哑铃硬拉|Single-leg Dumbbell Deadlift
#le 腿 哑铃 0 臀
高脚杯深蹲|Goblet Squat
#lf 腿 史密斯机 7 臀
史密斯机深蹲|Smith Machine Squat
史密斯机分腿蹲|Smith Machine Split Squat
史密斯机罗马尼亚硬拉|Smith Machine Romanian Deadlift
#lg 腿 自重 3 臀
徒手深蹲|Bodyweight Squat
徒手弓步蹲|Bodyweight Lunge
手枪深蹲|Pistol Squat
北欧腿弯举|Nordic Hamstring Curl
反向北欧挺身|Reverse Nordic Curl
哥萨克深蹲|Cossack Squat
#lh 腿 自重 6
靠墙静蹲|Wall Sit
#ga 臀 杠铃 0 腿 背
传统硬拉|Conventional Deadlift
相扑硬拉|Sumo Deadlift
杠铃臀推|Barbell Hip Thrust
杠铃臀桥|Barbell Glute Bridge
#gb 臀 六角杠 0 腿 背
六角杠硬拉|Trap Bar Deadlift
#gc 臀 固定器械 2
器械臀推|Machine Hip Thrust
器械髋外展|Machine Hip Abduction
器械后踢腿|Machine Glute Kickback
#gd 臀 绳索 2 腿
绳索后踢腿|Cable Kickback
绳索髋外展|Cable Hip Abduction
绳索胯下拉|Cable Pull-through
#ge 臀 自重 3 腿
臀桥|Glute Bridge
单腿臀桥|Single-leg Glute Bridge
单腿臀推|Single-leg Hip Thrust
蚌式开合|Clamshell
跪姿后踢腿|Donkey Kick
跪姿髋外展|Fire Hydrant
蛙式臀桥|Frog Pump
#gf 臀 壶铃 0 腿
壶铃摆动|Kettlebell Swing
壶铃硬拉|Kettlebell Deadlift
#gg 臀 史密斯机 7 腿
史密斯机臀推|Smith Machine Hip Thrust
#ia 肱二头 哑铃 1 前臂
哑铃弯举|Dumbbell Curl
交替哑铃弯举|Alternating Dumbbell Curl
锤式弯举|Hammer Curl
交叉锤式弯举|Cross-body Hammer Curl
上斜哑铃弯举|Incline Dumbbell Curl
集中弯举|Concentration Curl
哑铃牧师凳弯举|Dumbbell Preacher Curl
佐特曼弯举|Zottman Curl
蜘蛛弯举|Spider Curl
#ib 肱二头 杠铃 0 前臂
杠铃弯举|Barbell Curl
曲杆弯举|EZ-bar Curl
杠铃牧师凳弯举|Barbell Preacher Curl
拖曳弯举|Drag Curl
#ic 肱二头 绳索 2 前臂
绳索弯举|Cable Curl
绳索锤式弯举|Rope Hammer Curl
背向绳索弯举|Bayesian Curl
高位绳索弯举|High Cable Curl
#id 肱二头 固定器械 2 前臂
器械弯举|Machine Biceps Curl
#ta 肱三头 绳索 2
直杆下压|Triceps Pushdown
绳索下压|Rope Pushdown
反握下压|Reverse Grip Pushdown
单臂绳索下压|Single-arm Pushdown
绳索过顶臂屈伸|Cable Overhead Triceps Extension
绳索俯身臂屈伸|Cable Triceps Kickback
#tb 肱三头 哑铃 1
哑铃俯身臂屈伸|Dumbbell Triceps Kickback
哑铃仰卧臂屈伸|Dumbbell Skull Crusher
单臂哑铃颈后臂屈伸|Single-arm Overhead Triceps Extension
#tc 肱三头 哑铃 0
双手哑铃颈后臂屈伸|Two-hand Dumbbell Overhead Extension
#td 肱三头 杠铃 0 胸
窄握卧推|Close Grip Bench Press
杠铃仰卧臂屈伸|Barbell Skull Crusher
JM 卧推|JM Press
#te 肱三头 自重 3 胸
凳上臂屈伸|Bench Dip|凳上反屈伸
钻石俯卧撑|Diamond Push-up
#tf 肱三头 辅助器械 5 胸
助力双杠臂屈伸|Assisted Dip
#tg 肱三头 固定器械 2
器械臂屈伸|Machine Triceps Extension
#ka 核心 自重 6
平板支撑|Plank
侧平板支撑|Side Plank
中空支撑|Hollow Hold
L 形支撑|L-sit
哥本哈根平板支撑|Copenhagen Plank
#kb 核心 自重 3
卷腹|Crunch
仰卧起坐|Sit-up
反向卷腹|Reverse Crunch
自行车卷腹|Bicycle Crunch
仰卧举腿|Lying Leg Raise
悬垂举腿|Hanging Leg Raise
悬垂屈膝举腿|Hanging Knee Raise
两头起|V-up
死虫式|Dead Bug
鸟狗式|Bird Dog
龙旗|Dragon Flag
悬垂雨刷|Hanging Windshield Wiper
触踵卷腹|Heel Touch
#kc 核心 绳索 2
跪姿绳索卷腹|Kneeling Cable Crunch
绳索伐木|Cable Wood Chop
帕洛夫推|Pallof Press
绳索侧屈|Cable Side Bend
#kd 核心 固定器械 2
器械卷腹|Machine Crunch
器械转体|Rotary Torso
#ke 核心 哑铃 0
负重俄罗斯转体|Weighted Russian Twist
哑铃侧屈|Dumbbell Side Bend
负重卷腹|Weighted Crunch
#kf 核心 健腹轮 3 肩
跪姿健腹轮|Kneeling Ab Wheel Rollout
站姿健腹轮|Standing Ab Wheel Rollout
#va 小腿 固定器械 2
站姿提踵|Standing Calf Raise
坐姿提踵|Seated Calf Raise
腿举机提踵|Leg Press Calf Raise
#vb 小腿 自重 3
单腿提踵|Single-leg Calf Raise
靠墙勾脚|Tibialis Raise
#fa 前臂 单杠 6 背
悬垂|Dead Hang
屈臂悬垂|Flexed Arm Hang
#fb 前臂 杠铃 0 肱二头
杠铃腕弯举|Barbell Wrist Curl
杠铃反向腕弯举|Reverse Barbell Wrist Curl
杠铃反握弯举|Reverse Barbell Curl
#fc 前臂 哑铃 1
哑铃腕弯举|Dumbbell Wrist Curl
哑铃反向腕弯举|Reverse Dumbbell Wrist Curl
`
// Editable volume estimates, not measured biomechanical loads.
// Preserve explicit nonzero edits when migrating older presets.
export const oldFactors={ch2:.8,vb0:.95}
const factors={
 ch0:.7,ch1:.5,ch2:.75,ch3:.5,ch4:.7,ch5:.7,ch6:1,ci0:1,ci1:.7,
 ba0:1,ba1:1,ba2:1,bb0:1,bb1:1,bb2:1,bb3:1,bb4:.6,bb5:.6,bb6:1,bc0:1,bc1:1,
 bi0:.6,bi1:.3,sh0:.75,sh1:1,lg0:.85,lg1:.8,lg2:.9,lg3:.85,lg4:.85,lg5:.8,
 ge0:.5,ge1:.55,ge2:.55,ge3:.1,ge4:.15,ge5:.15,ge6:.5,te0:.6,te1:.7,tf0:1,
 kb0:.3,kb1:.6,kb2:.3,kb3:.35,kb4:.3,kb5:.3,kb6:.25,kb7:.6,kb8:.15,kb9:.2,
 kb10:.8,kb11:.3,kb12:.3,kf0:.55,kf1:.75,vb0:1,vb1:.1,
 // Standing raises move the body. Seated and leg-press variants support the torso.
 va0:1,va1:0,va2:0,
 // Squats and lunges include the moving body mass in addition to the implement.
 lc0:.85,lc1:.85,lc2:.85,lc3:.85,lc4:.85,lc5:.85,lc6:.8,lc7:.8,
 ld0:.8,ld1:.8,ld2:.8,ld3:.8,ld4:.8,ld5:.85,ld6:.9,le0:.85,
 lf0:.85,lf1:.8,la3:.7,la4:.75,la5:.85,
 // Bridges, thrusts and weighted trunk flexion follow their unweighted variants.
 ga2:.5,ga3:.5,gg0:.5,gc0:.5,ke2:.3
}
export const library=data.trim().slice(1).split('\n#').flatMap(group=>{
 const [header,...lines]=group.trim().split('\n')
 const [prefix,primary,equipment,m,...secondary]=header.split(' ')
 return lines.map((line,i)=>{
  const [zh,en,...aliases]=line.replaceAll(',','|').split('|')
  return {id:prefix+i,bodyweightFactor:factors[prefix+i]??0,muscleContributions:initial(prefix+i),zh,en,aliases,primary,secondary,equipment,mode:+m,notes:'',custom:false,archived:false}
 })
})
