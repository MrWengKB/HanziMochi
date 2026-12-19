(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  const CONFIG = {
    MAX_STAGE_CAP: 20,
    GROWTH_PER_LEVEL: 10,
    GROWTH_PER_SLOT: 3,
    WORD_BONUS: 1,
    INITIAL_BONUS: 0.5,
    FINAL_BONUS: 0.5,
    PLAYER_SPEED: 225,
    PLAYER_RADIUS: 24,
    WILD_RADIUS: 22,
    MUSHROOM_RADIUS: 15,
    EXIT_RADIUS: 34,
    PREVIEW_DISTANCE: 82,
    EAT_DISTANCE: 36,
    EXIT_DISTANCE: 42
  };

  /**
   * Curated, verified Chinese character composition rules: [A, B, C]
   * Bidirectional: A + B -> C or B + A -> C.
   * Covers exact visual decompositions and standard primary-school radical equivalents
   * (亻=人, 氵=水, 扌=手, 忄=心, 讠=言, 钅=金, ⺮=竹, 衤=衣).
   */
  const COMPOSITION_RULES = [
    ['一', '二', '三'], ['一', '人', '大'], ['一', '从', '丛'], ['一', '十', '土'],
    ['一', '十', '士'], ['一', '卜', '下'], ['一', '口', '日'], ['一', '土', '王'],
    ['一', '大', '天'], ['一', '大', '夫'], ['一', '日', '目'], ['一', '木', '末'],
    ['一', '木', '本'], ['一', '火', '灭'], ['一', '白', '百'], ['丁', '厂', '厅'],
    ['丁', '口', '可'], ['丁', '手', '打'], ['丁', '火', '灯'], ['丁', '页', '顶'],
    ['七', '刀', '切'], ['上', '下', '卡'], ['上', '言', '让'], ['下', '口', '吓'],
    ['下', '虫', '虾'], ['不', '土', '坏'], ['不', '心', '怀'], ['不', '木', '杯'],
    ['不', '正', '歪'], ['不', '王', '环'], ['专', '人', '传'], ['专', '车', '转'],
    ['两', '人', '俩'], ['两', '车', '辆'], ['中', '口', '串'], ['中', '禾', '种'],
    ['中', '金', '钟'], ['主', '人', '住'], ['主', '水', '注'], ['主', '虫', '蛀'],
    ['义', '虫', '蚁'], ['义', '言', '议'], ['乎', '口', '呼'], ['也', '人', '他'],
    ['也', '土', '地'], ['也', '女', '她'], ['也', '水', '池'], ['买', '十', '卖'],
    ['争', '目', '睁'], ['争', '竹', '筝'], ['争', '青', '静'], ['二', '人', '夫'],
    ['云', '人', '会'], ['云', '力', '动'], ['井', '言', '讲'], ['交', '口', '咬'],
    ['交', '木', '校'], ['交', '车', '较'], ['亲', '斤', '新'], ['人', '从', '众'],
    ['人', '共', '供'], ['人', '分', '份'], ['人', '到', '倒'], ['人', '十', '什'],
    ['人', '半', '伴'], ['人', '子', '仔'], ['人', '寸', '付'], ['人', '山', '仙'],
    ['人', '建', '健'], ['人', '故', '做'], ['人', '旁', '傍'], ['人', '更', '便'],
    ['人', '木', '休'], ['人', '本', '体'], ['人', '火', '伙'], ['人', '牛', '件'],
    ['人', '王', '全'], ['人', '白', '伯'], ['人', '直', '值'], ['人', '立', '位'],
    ['人', '舌', '舍'], ['人', '衣', '依'], ['人', '言', '信'], ['人', '言', '认'],
    ['人', '象', '像'], ['人', '门', '们'], ['人', '门', '闪'], ['今', '心', '念'],
    ['从', '土', '坐'], ['代', '衣', '袋'], ['余', '水', '涂'], ['你', '心', '您'],
    ['儿', '口', '兄'], ['儿', '口', '四'], ['元', '口', '园'], ['元', '王', '玩'],
    ['兄', '示', '祝'], ['先', '水', '洗'], ['八', '刀', '分'], ['八', '力', '办'],
    ['八', '口', '只'], ['公', '木', '松'], ['其', '月', '期'], ['其', '木', '棋'],
    ['具', '十', '真'], ['冒', '巾', '帽'], ['军', '手', '挥'], ['几', '木', '朵'],
    ['几', '木', '机'], ['刀', '前', '剪'], ['刀', '口', '叨'], ['刀', '另', '别'],
    ['刀', '居', '剧'], ['刀', '禾', '利'], ['刀', '舌', '刮'], ['刀', '贝', '则'],
    ['分', '米', '粉'], ['则', '厂', '厕'], ['则', '水', '测'], ['力', '又', '劝'],
    ['力', '口', '加'], ['力', '口', '另'], ['力', '工', '功'], ['力', '田', '男'],
    ['加', '口', '咖'], ['加', '木', '架'], ['加', '贝', '贺'], ['劳', '口', '唠'],
    ['劳', '手', '捞'], ['包', '手', '抱'], ['包', '水', '泡'], ['包', '足', '跑'],
    ['包', '食', '饱'], ['化', '十', '华'], ['十', '又', '支'], ['十', '口', '古'],
    ['十', '口', '叶'], ['十', '日', '早'], ['十', '水', '汁'], ['十', '立', '辛'],
    ['十', '言', '计'], ['十', '金', '针'], ['千', '口', '舌'], ['午', '言', '许'],
    ['半', '月', '胖'], ['单', '弓', '弹'], ['卖', '言', '读'], ['卜', '衣', '补'],
    ['却', '月', '脚'], ['卷', '口', '圈'], ['厂', '相', '厢'], ['原', '心', '愿'],
    ['厨', '木', '橱'], ['去', '水', '法'], ['又', '寸', '对'], ['又', '见', '观'],
    ['又', '鸟', '鸡'], ['及', '口', '吸'], ['及', '土', '圾'], ['及', '木', '极'],
    ['反', '木', '板'], ['反', '贝', '贩'], ['反', '食', '饭'], ['发', '广', '废'],
    ['口', '合', '哈'], ['口', '向', '响'], ['口', '员', '圆'], ['口', '咸', '喊'],
    ['口', '土', '吐'], ['口', '士', '吉'], ['口', '大', '因'], ['口', '天', '吞'],
    ['口', '天', '吴'], ['口', '女', '如'], ['口', '少', '吵'], ['口', '巴', '吧'],
    ['口', '巾', '吊'], ['口', '才', '团'], ['口', '拉', '啦'], ['口', '斤', '听'],
    ['口', '木', '困'], ['口', '牙', '呀'], ['口', '牛', '告'], ['口', '玉', '国'],
    ['口', '禾', '和'], ['口', '虫', '虽'], ['口', '贝', '员'], ['口', '那', '哪'],
    ['口', '门', '问'], ['口', '阿', '啊'], ['口', '非', '啡'], ['口', '马', '吗'],
    ['古', '女', '姑'], ['古', '月', '胡'], ['句', '多', '够'], ['只', '禾', '积'],
    ['只', '言', '识'], ['可', '大', '奇'], ['可', '水', '河'], ['台', '女', '始'],
    ['台', '手', '抬'], ['司', '言', '词'], ['各', '足', '路'], ['合', '手', '拾'],
    ['合', '手', '拿'], ['合', '竹', '答'], ['吉', '水', '洁'], ['同', '水', '洞'],
    ['同', '金', '铜'], ['吴', '言', '误'], ['告', '非', '靠'], ['咸', '心', '感'],
    ['因', '心', '恩'], ['因', '火', '烟'], ['土', '成', '城'], ['土', '日', '里'],
    ['土', '月', '肚'], ['土', '皮', '坡'], ['土', '立', '垃'], ['土', '者', '堵'],
    ['坐', '广', '座'], ['士', '心', '志'], ['壮', '衣', '装'], ['多', '禾', '移'],
    ['大', '小', '尖'], ['大', '广', '庆'], ['大', '田', '奋'], ['大', '羊', '美'],
    ['夫', '手', '扶'], ['夫', '见', '规'], ['失', '禾', '秩'], ['失', '足', '跌'],
    ['失', '金', '铁'], ['奇', '木', '椅'], ['奇', '马', '骑'], ['女', '子', '好'],
    ['女', '生', '姓'], ['女', '而', '耍'], ['女', '西', '要'], ['女', '马', '妈'],
    ['子', '木', '李'], ['它', '虫', '蛇'], ['安', '手', '按'], ['安', '木', '案'],
    ['官', '竹', '管'], ['官', '食', '馆'], ['察', '手', '擦'], ['寸', '日', '时'],
    ['寸', '而', '耐'], ['寸', '言', '讨'], ['寸', '身', '射'], ['对', '木', '树'],
    ['射', '言', '谢'], ['尊', '足', '蹲'], ['少', '水', '沙'], ['少', '火', '炒'],
    ['屋', '手', '握'], ['山', '鸟', '岛'], ['工', '虫', '虹'], ['巨', '手', '拒'],
    ['巨', '木', '柜'], ['己', '言', '记'], ['己', '走', '起'], ['巴', '手', '把'],
    ['巴', '爪', '爬'], ['巴', '父', '爸'], ['市', '门', '闹'], ['干', '水', '汗'],
    ['干', '竹', '竿'], ['干', '走', '赶'], ['平', '言', '评'], ['并', '手', '拼'],
    ['并', '食', '饼'], ['广', '木', '床'], ['弓', '虽', '强'], ['弓', '长', '张'],
    ['弟', '木', '梯'], ['心', '每', '悔'], ['心', '田', '思'], ['心', '白', '怕'],
    ['心', '相', '想'], ['心', '自', '息'], ['心', '青', '情'], ['心', '非', '悲'],
    ['心', '音', '意'], ['必', '禾', '秘'], ['快', '竹', '筷'], ['总', '耳', '聪'],
    ['我', '食', '饿'], ['我', '鸟', '鹅'], ['户', '手', '护'], ['户', '方', '房'],
    ['户', '羽', '扇'], ['扁', '竹', '篇'], ['手', '支', '技'], ['手', '斗', '抖'],
    ['手', '斤', '折'], ['手', '是', '提'], ['手', '末', '抹'], ['手', '母', '拇'],
    ['手', '比', '批'], ['手', '爪', '抓'], ['手', '白', '拍'], ['手', '皮', '披'],
    ['手', '目', '看'], ['手', '立', '拉'], ['手', '童', '撞'], ['手', '般', '搬'],
    ['手', '足', '捉'], ['手', '难', '摊'], ['手', '非', '排'], ['手', '齐', '挤'],
    ['支', '木', '枝'], ['支', '羽', '翅'], ['敬', '言', '警'], ['文', '虫', '蚊'],
    ['斗', '禾', '科'], ['斗', '米', '料'], ['方', '言', '访'], ['日', '月', '明'],
    ['日', '木', '果'], ['日', '生', '星'], ['日', '禾', '香'], ['日', '立', '音'],
    ['日', '西', '晒'], ['日', '门', '间'], ['日', '青', '晴'], ['日', '音', '暗'],
    ['易', '足', '踢'], ['是', '页', '题'], ['更', '石', '硬'], ['月', '退', '腿'],
    ['木', '林', '森'], ['木', '果', '棵'], ['木', '登', '橙'], ['木', '目', '相'],
    ['木', '直', '植'], ['木', '示', '标'], ['木', '立', '亲'], ['木', '羊', '样'],
    ['木', '门', '闲'], ['末', '衣', '袜'], ['本', '竹', '笨'], ['朵', '身', '躲'],
    ['束', '辛', '辣'], ['林', '水', '淋'], ['果', '言', '课'], ['果', '页', '颗'],
    ['正', '言', '证'], ['每', '水', '海'], ['毛', '竹', '笔'], ['气', '水', '汽'],
    ['水', '永', '泳'], ['水', '由', '油'], ['水', '留', '溜'], ['水', '目', '泪'],
    ['水', '票', '漂'], ['水', '羊', '洋'], ['水', '胡', '湖'], ['水', '舌', '活'],
    ['水', '难', '滩'], ['水', '青', '清'], ['水', '骨', '滑'], ['水', '鱼', '渔'],
    ['求', '王', '球'], ['火', '考', '烤'], ['火', '者', '煮'], ['火', '能', '熊'],
    ['牙', '鸟', '鸦'], ['王', '见', '现'], ['王', '里', '理'], ['甘', '舌', '甜'],
    ['田', '雨', '雷'], ['甲', '鸟', '鸭'], ['番', '羽', '翻'], ['皮', '石', '破'],
    ['皮', '衣', '被'], ['目', '羊', '着'], ['目', '青', '睛'], ['相', '竹', '箱'],
    ['示', '西', '票'], ['示', '见', '视'], ['立', '米', '粒'], ['立', '里', '童'],
    ['竹', '间', '简'], ['竹', '龙', '笼'], ['米', '青', '精'], ['羊', '鱼', '鲜'],
    ['而', '雨', '需'], ['耳', '门', '闻'], ['舌', '言', '话'], ['虫', '马', '蚂'],
    ['言', '迷', '谜'], ['言', '青', '请'], ['足', '采', '踩'], ['路', '雨', '露'],
    ['车', '非', '辈']
  ];

  // Supplemental common elementary 2-char words in case any aren't in CSV 可配词
  const EXTRA_WORDS = [
    '人口', '大口', '小口', '大鱼', '鱼儿', '白衣', '大衣', '耳目', '木门', '开门',
    '关门', '大门', '小门', '水田', '田地', '日月', '明天', '光明', '大地', '白云',
    '蓝天', '太阳', '月亮', '星星', '朋友', '同学', '老师', '学校', '中国', '开心',
    '快乐', '高兴', '水果', '花朵', '小鸟', '小猫', '小狗', '森林', '公园', '花园',
    '春天', '夏天', '秋天', '冬天', '上午', '中午', '下午', '早上', '晚上', '今天',
    '昨天', '今年', '明年', '去年', '大小', '多少', '上下', '左右', '前后', '东西',
    '南北', '男女', '父母', '兄弟', '姐妹', '家人', '大人', '小孩', '儿子', '女儿',
    '山羊', '小羊', '大马', '小马', '木马', '白马', '水牛', '小牛', '山石', '石头',
    '火山', '山上', '山下', '水中', '河水', '海水', '雨水', '大风', '风雨', '雷雨',
    '风云', '云朵', '雪白', '红色', '黄色', '绿色', '蓝色', '黑色', '白色', '好看',
    '好吃', '好玩', '好人', '好事', '办法', '故事', '音乐', '声音', '眼睛', '耳朵',
    '嘴巴', '双手', '大手', '小手', '手心', '小心', '用心', '关心', '放心', '安心',
    '信心', '热心', '真心', '读书', '看书', '写字', '画画', '唱歌', '跳舞', '跑步',
    '游泳', '打球', '拍球', '踢球', '汽车', '火车', '马车', '电车', '车站', '公路',
    '马路', '道路', '桥梁', '房屋', '房间', '客厅', '书房', '教室', '操场', '商店',
    '医院', '医生', '护士', '工人', '农民', '军人', '警察', '语言', '说话', '听话',
    '问好', '你好', '再见', '谢谢', '对不起', '问题', '时间', '空间', '中间', '地球',
    '世界', '城市', '农村', '海边', '湖水', '池塘', '草地', '树木', '树叶', '果树',
    '苹果', '西瓜', '玉米', '大米', '小米', '白米', '米饭', '早饭', '午饭', '晚饭',
    '面条', '面包', '蛋糕', '糖果', '饮料', '牛奶', '茶叶', '书包', '铅笔', '毛笔',
    '尺子', '本子', '课本', '作业', '黑板', '桌子', '椅子', '窗户', '雨伞', '衣服',
    '裤子', '裙子', '鞋子', '袜子', '帽子', '围巾', '手套', '钟表', '电话', '电脑',
    '电视', '电影', '飞机', '轮船', '小船', '自行车', '安全', '健康', '安静', '干净',
    '整齐', '漂亮', '美丽', '可爱', '聪明', '勇敢', '努力', '认真', '仔细', '温柔',
    '温暖', '凉快', '热闹', '奇怪', '特别', '重要', '容易', '困难', '简单', '清楚',
    '明白', '知道', '了解', '认识', '发现', '发明', '变化', '成长', '进步', '成功',
    '胜利', '坚持', '保护', '帮助', '关心', '照顾', '分享', '合作', '团结', '友谊',
    '礼貌', '诚实', '善良', '谦虚', '骄傲', '生气', '害怕', '紧张', '着急', '难过',
    '伤心', '感动', '感谢', '欢迎', '庆祝', '祝福', '希望', '梦想', '愿望', '将来'
  ];

  // Built-in fallback CSV (used if fetch('./hanzilist.csv') fails, e.g. direct file:// launch)
  const FALLBACK_CSV_TEXT = [
    '生字,拼音1,拼音2,声母1,声母2,韵母1,韵母2,汉字结构,年级,课次,可配词',
    '一,yī,,y,,i,,独体,一年级,第一课,一些 一共 一心 一样 一起',
    '二,èr,,,,er,,独体,一年级,第一课,',
    '人,rén,,r,,en,,独体,一年级,第一课,大人 女人 人们 主人 家人 客人',
    '口,kǒu,,k,,ou,,独体,一年级,第一课,门口 口渴 人口',
    '耳,ěr,,,,er,,独体,一年级,第一课,耳朵',
    '五,wǔ,,w,,u,,独体,一年级,第一课,五颜',
    '牙,yá,,y,,ia,,独体,一年级,第一课,刷牙 牙刷',
    '衣,yī,,y,,i,,独体,一年级,第一课,上衣 衣服 雨衣',
    '鱼,yú,,y,,ü,,独体,一年级,第一课,小鱼 吃鱼 金鱼',
    '雨,yǔ,,y,,ü,,独体,一年级,第一课,下雨 大雨 小雨 雨衣 风雨',
    '八,bā,,b,,a,,独体,一年级,第二课,八方',
    '巴,bā,,b,,a,,独体,一年级,第二课,尾巴 嘴巴 巴士',
    '父,fù,,f,,u,,独体,一年级,第二课,父母 父亲',
    '母,mǔ,,m,,u,,独体,一年级,第二课,父母 母亲',
    '马,mǎ,,m,,a,,独体,一年级,第二课,大马 小马 木马 马上 马路',
    '木,mù,,m,,u,,独体,一年级,第二课,木头 木马 树木',
    '女,nǚ,,n,,ü,,独体,一年级,第二课,女人 女儿 女生',
    '土,tǔ,,t,,u,,独体,一年级,第二课,土地 泥土',
    '也,yě,,y,,ie,,独体,一年级,第二课,也有',
    '爸,bà,,b,,a,,上下,一年级,第二课,',
    '妈,mā,,m,,a,,左右,一年级,第二课,',
    '他,tā,,t,,a,,左右,一年级,第二课,他们',
    '她,tā,,t,,a,,左右,一年级,第二课,',
    '禾,hé,,h,,e,,独体,一年级,第三课,',
    '和,hé,huó,h,h,e,uo,左右,一年级,第三课,暖和',
    '河,hé,,h,,e,,左右,一年级,第三课,小河 河水 山河',
    '可,kě,,k,,e,,两面包围,一年级,第三课,可以 可爱',
    '力,lì,,l,,i,,独体,一年级,第三课,力气 努力',
    '立,lì,,l,,i,,独体,一年级,第三课,立刻',
    '米,mǐ,,m,,i,,独体,一年级,第三课,大米 小米 白米 米饭',
    '气,qì,,q,,i,,独体,一年级,第三课,力气 天气 生气 空气',
    '日,rì,,r,,i,,独体,一年级,第四课,日月 生日 值日',
    '十,shí,,sh,,i,,独体,一年级,第四课,十分 十全',
    '石,shí,,sh,,i,,独体,一年级,第四课,石头 大石 小石',
    '子,zǐ,,z,,i,,独体,一年级,第四课,儿子 尺子 句子',
    '山,shān,,sh,,an,,独体,一年级,第五课,山河 山羊 上山',
    '羊,yáng,,y,,iang,,独体,一年级,第五课,山羊 小羊',
    '早,zǎo,,z,,ao,,上下,一年级,第五课,早安 早上 早饭',
    '大,dà,,d,,a,,独体,一年级,第六课,大人 大雨 大米 大马 大家',
    '小,xiǎo,,x,,iao,,独体,一年级,第六课,小鱼 小雨 小河 小米 小马 小鸟',
    '田,tián,,t,,ian,,独体,一年级,第六课,田地 水田',
    '男,nán,,n,,an,,上下,一年级,第六课,男人 男生',
    '鸟,niǎo,,n,,iao,,独体,一年级,第六课,小鸟 飞鸟',
    '上,shàng,,sh,,ang,,独体,一年级,第六课,上衣 上山 上学 上午',
    '下,xià,,x,,ia,,独体,一年级,第六课,下雨 下山 下午',
    '花,huā,,h,,ua,,上下,一年级,第七课,花朵 花草 红花',
    '火,huǒ,,h,,uo,,独体,一年级,第七课,火车 大火 火山',
    '叶,yè,,y,,ie,,左右,一年级,第七课,树叶 叶子',
    '门,mén,,m,,en,,独体,一年级,第八课,门口 开门 大门 出门',
    '目,mù,,m,,u,,独体,一年级,第八课,耳目 目光',
    '手,shǒu,,sh,,ou,,独体,一年级,第八课,洗手 大手 小手 手心',
    '问,wèn,,w,,en,,三面包围,一年级,第八课,问题 问好',
    '看,kàn,kān,k,k,an,an,半包围,一年级,第八课,看书 好看 看见',
    '白,bái,,b,,ai,,独体,一年级,第十课,白云 白米 明白 白色',
    '地,dì,de,d,d,i,e,左右,一年级,第十课,大地 土地 田地 草地',
    '风,fēng,,f,,eng,,独体,一年级,第十课,风雨 大风 风儿',
    '好,hǎo,hào,h,h,ao,ao,左右,一年级,第十课,你好 好看 好吃 好玩',
    '水,shuǐ,,sh,,ui,,独体,一年级,第十课,河水 雨水 水果 洗手',
    '天,tiān,,t,,ian,,独体,一年级,第十课,天气 明天 白天 蓝天',
    '月,yuè,,y,,üe,,独体,一年级,第十课,日月 月亮 岁月',
    '云,yún,,y,,ün,,独体,一年级,第十课,白云 风云 云朵',
    '青,qīng,,q,,ing,,上下,一年级,第十二课,青草 青蛙',
    '生,shēng,,sh,,eng,,独体,一年级,第十五课,生日 学生 男生 女生',
    '明,míng,,m,,ing,,左右,一年级,第十七课,明天 光明 明白 聪明',
    '星,xīng,,x,,ing,,上下,一年级,第十七课,星星 星期',
    '尖,jiān,,j,,ian,,上下,一年级,第十八课,笔尖 尖叫',
    '光,guāng,,g,,uang,,上下,二年级,第六课,光明 阳光 月光 目光',
    '晴,qíng,,q,,ing,,左右,二年级,第九课,晴天 晴朗',
    '清,qīng,,q,,ing,,左右,二年级,第十课,清水 清楚 清凉',
    '林,lín,,l,,in,,左右,二年级,第四课,森林 树林',
    '树,shù,,sh,,u,,左中右,二年级,第四课,大树 树木 树叶',
    '休,xiū,,x,,iu,,左右,三年级,第六课,休息 午休',
    '鲜,xiān,,x,,ian,,左右,三年级,第四课,新鲜 鲜花',
    '美,měi,,m,,ei,,上下,二年级,第一课,美丽 美好 优美',
    '思,sī,,s,,i,,上下,三年级,第二课,思考 意思 思想',
    '心,xīn,,x,,in,,独体,一年级,第九课,开心 用心 小心 关心 安心',
    '想,xiǎng,,x,,iang,,上下,二年级,第四课,想法 思想 梦想',
    '相,xiāng,xiàng,x,x,iang,iang,左右,二年级,第六课,相信 相同 互相',
    '湖,hú,,h,,u,,左中右,三年级,第十一课,湖水 西湖',
    '海,hǎi,,h,,ai,,左右,二年级,第十八课,大海 海水 海边',
    '每,měi,,m,,ei,,上下,一年级,第十七课,每天 每个 每年',
    '闻,wén,,w,,en,,三面包围,二年级,第七课,新闻 听闻',
    '间,jiān,,j,,ian,,三面包围,一年级,第十一课,时间 房间 中间',
    '闪,shǎn,,sh,,an,,三面包围,二年级,第九课,闪电 闪亮',
    '闹,nào,,n,,ao,,三面包围,二年级,第十七课,热闹 吵闹',
    '市,shì,,sh,,i,,上下,二年级,第十七课,城市 市场',
    '闲,xián,,x,,ian,,三面包围,四年级,第八课,空闲 休闲',
    '香,xiāng,,x,,iang,,上下,一年级,第十二课,香味 鲜香 香甜',
    '雷,léi,,l,,ei,,上下,一年级,第十课,雷雨 打雷 春雷'
  ].join('\n');

  // Build bidirectional multi-output composition lookup map: key = sorted pair "A|B" -> [C1, C2, ...]
  const compositionMap = new Map();
  COMPOSITION_RULES.forEach(function (rule) {
    const a = rule[0];
    const b = rule[1];
    const c = rule[2];
    const key = a < b ? a + '|' + b : b + '|' + a;
    if (!compositionMap.has(key)) {
      compositionMap.set(key, []);
    }
    const list = compositionMap.get(key);
    if (list.indexOf(c) === -1) {
      list.push(c);
    }
  });

  /**
   * Look up ALL characters C that can be formed by combining a and b (bidirectional).
   * Example: findCompositions('十', '口') -> ['古', '叶']; findCompositions('人', '门') -> ['们', '闪'].
   */
  function findCompositions(a, b) {
    if (!a || !b || a === b) return [];
    const key = a < b ? a + '|' + b : b + '|' + a;
    return compositionMap.get(key) || [];
  }

  /**
   * Look up the first character C formed by combining a and b, or null.
   */
  function findComposition(a, b) {
    const list = findCompositions(a, b);
    return list.length > 0 ? list[0] : null;
  }

  const CSV_TEMPLATE_HEADER = '生字,拼音1,拼音2,声母1,声母2,韵母1,韵母2,汉字结构,年级,课次,可配词';

  /**
   * Auto-detect UTF-8 or GBK (common when saving CSV from Chinese Excel / WPS).
   */
  function decodeCSVBuffer(buffer) {
    if (typeof TextDecoder === 'undefined') {
      return '';
    }
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch (_) {
      try {
        return new TextDecoder('gbk').decode(buffer);
      } catch (_2) {
        return new TextDecoder('utf-8').decode(buffer);
      }
    }
  }

  /**
   * Minimal RFC-4180 CSV line splitter supporting quoted fields.
   */
  function splitCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        result.push(current);
        current = '';
      } else {
        current += ch;
      }
    }
    result.push(current);
    if (result.length === 1 && result[0].indexOf('，') !== -1) {
      return result[0].split('，');
    }
    return result;
  }

  /**
   * Parse hanzilist.csv text into structured dataset.
   */
  function parseCSVText(text, sourceLabel) {
    const cleanText = (text || '').replace(/^\uFEFF/, '');
    const lines = cleanText.split(/\r?\n/).filter(function (l) {
      return l.trim().length > 0;
    });
    if (lines.length < 2) {
      throw new Error('CSV 内容为空或格式不正确');
    }

    const headers = splitCSVLine(lines[0]).map(function (h) { return h.trim(); });
    const colIndex = {};
    headers.forEach(function (h, idx) { colIndex[h] = idx; });

    const getCol = function (cols, name) {
      const idx = colIndex[name];
      return idx !== undefined && cols[idx] !== undefined ? cols[idx].trim() : '';
    };

    const entries = [];
    const charMap = new Map();
    const wordSet = new Set();
    const grades = [];
    const lessonsByGrade = {};
    const lessonOrderMap = new Map(); // "grade|lesson" -> sequential index
    let lessonSeq = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = splitCSVLine(lines[i]);
      const hanzi = getCol(cols, '生字') || getCol(cols, '汉字');
      if (!hanzi) continue;

      const p1 = getCol(cols, '拼音1') || getCol(cols, '读音') || getCol(cols, '拼音');
      const p2 = getCol(cols, '拼音2');
      let s1 = getCol(cols, '声母1');
      let s2 = getCol(cols, '声母2');
      let y1 = getCol(cols, '韵母1');
      let y2 = getCol(cols, '韵母2');

      const pinyins = [];
      const initials = [];
      const finals = [];

      if (p1) {
        pinyins.push(p1);
        const parsed1 = HM.Pinyin.parsePinyin(p1);
        const ini1 = s1 || parsed1.initial;
        const fin1 = y1 || parsed1.final;
        if (ini1 && initials.indexOf(ini1) === -1) initials.push(ini1);
        if (fin1 && finals.indexOf(fin1) === -1) finals.push(fin1);
      }
      if (p2) {
        pinyins.push(p2);
        const parsed2 = HM.Pinyin.parsePinyin(p2);
        const ini2 = s2 || parsed2.initial;
        const fin2 = y2 || parsed2.final;
        if (ini2 && initials.indexOf(ini2) === -1) initials.push(ini2);
        if (fin2 && finals.indexOf(fin2) === -1) finals.push(fin2);
      }

      const structure = getCol(cols, '汉字结构') || getCol(cols, '结构') || '其他';
      const isSingleBody = structure.indexOf('独体') !== -1;
      const grade = getCol(cols, '年级') || '一年级';
      const lesson = getCol(cols, '课次') || '第一课';

      if (grades.indexOf(grade) === -1) {
        grades.push(grade);
        lessonsByGrade[grade] = [];
      }
      if (lessonsByGrade[grade].indexOf(lesson) === -1) {
        lessonsByGrade[grade].push(lesson);
      }
      const glKey = grade + '|' + lesson;
      if (!lessonOrderMap.has(glKey)) {
        lessonOrderMap.set(glKey, lessonSeq++);
      }

      const wordsRaw = getCol(cols, '可配词');
      if (wordsRaw) {
        wordsRaw.split(/\s+/).forEach(function (w) {
          const trimmed = w.trim();
          if (trimmed.length === 2) {
            wordSet.add(trimmed);
          }
        });
      }

      const entry = {
        char: hanzi,
        pinyin: p1 || '',
        pinyin2: p2 || '',
        displayPinyin: p2 ? (p1 + ' / ' + p2) : (p1 || ''),
        pinyins: pinyins,
        initials: initials,
        finals: finals,
        structure: structure,
        isSingleBody: isSingleBody,
        grade: grade,
        lesson: lesson,
        lessonIndex: lessonOrderMap.get(glKey)
      };

      entries.push(entry);
      if (!charMap.has(hanzi)) {
        charMap.set(hanzi, entry);
      }
    }

    if (entries.length === 0) {
      throw new Error('未识别到有效生字行，请检查第一行表头是否包含「生字」列');
    }

    // Add supplemental curated 2-char word bank (from js/words.js + built-in fallback EXTRA_WORDS)
    if (typeof HM.EXTRA_WORDS_PACKED === 'string' && HM.EXTRA_WORDS_PACKED.length >= 2) {
      const packed = HM.EXTRA_WORDS_PACKED;
      for (let i = 0; i + 1 < packed.length; i += 2) {
        wordSet.add(packed.slice(i, i + 2));
      }
    }
    EXTRA_WORDS.forEach(function (w) {
      if (w.length === 2) {
        wordSet.add(w);
      }
    });

    return {
      source: sourceLabel || 'csv',
      entries: entries,
      charMap: charMap,
      wordSet: wordSet,
      grades: grades,
      lessonsByGrade: lessonsByGrade,
      lessonOrderMap: lessonOrderMap
    };
  }

  /**
   * Load dataset from ./hanzilist.csv with automatic fallback to built-in test dataset.
   */
  async function loadDataset() {
    try {
      const resp = await fetch('./hanzilist.csv', { cache: 'no-cache' });
      if (!resp.ok) {
        throw new Error('HTTP ' + resp.status);
      }
      const text = await resp.text();
      return parseCSVText(text, 'hanzilist.csv');
    } catch (err) {
      console.warn('[HanziMochi] 未能读取 hanzilist.csv，已启用内置测试字库:', err.message);
      return parseCSVText(FALLBACK_CSV_TEXT, 'fallback');
    }
  }

  /**
   * Look up sequential lesson index for (grade, lesson).
   */
  function getLessonIndex(dataset, grade, lesson) {
    const key = grade + '|' + lesson;
    return dataset.lessonOrderMap.has(key) ? dataset.lessonOrderMap.get(key) : 0;
  }

  /**
   * Get effective character pool within inclusive range [startGrade/startLesson .. endGrade/endLesson].
   */
  function getEffectivePoolRange(dataset, startGrade, startLesson, endGrade, endLesson) {
    const startIdx = getLessonIndex(dataset, startGrade, startLesson);
    const endIdx = getLessonIndex(dataset, endGrade, endLesson);
    const lo = Math.min(startIdx, endIdx);
    const hi = Math.max(startIdx, endIdx);
    return dataset.entries.filter(function (entry) {
      return entry.lessonIndex >= lo && entry.lessonIndex <= hi;
    });
  }

  /**
   * Legacy cumulative pool helper (from first lesson up to grade/lesson).
   */
  function getEffectivePool(dataset, grade, lesson) {
    const firstGrade = dataset.grades[0] || grade;
    const firstLesson = (dataset.lessonsByGrade[firstGrade] && dataset.lessonsByGrade[firstGrade][0]) || lesson;
    return getEffectivePoolRange(dataset, firstGrade, firstLesson, grade, lesson);
  }

  /**
   * Check whether a+b or b+a forms a valid 2-character word in dataset.wordSet.
   * Returns an array of valid 2-char words (0, 1, or rarely 2 if both orders are words).
   */
  function findFormedWords(dataset, a, b) {
    if (!a || !b || a === b) return [];
    const results = [];
    const ab = a + b;
    const ba = b + a;
    if (dataset.wordSet.has(ab)) results.push(ab);
    if (dataset.wordSet.has(ba) && ba !== ab) results.push(ba);
    return results;
  }

  /**
   * Compute stats for a given effective pool (for curriculum preview).
   */
  function getPoolStats(dataset, pool) {
    const poolSet = new Set();
    let singleBodyCount = 0;
    pool.forEach(function (e) {
      poolSet.add(e.char);
      if (e.isSingleBody) singleBodyCount++;
    });

    let wordCount = 0;
    dataset.wordSet.forEach(function (w) {
      if (poolSet.has(w[0]) && poolSet.has(w[1])) {
        wordCount++;
      }
    });

    let compCount = 0;
    COMPOSITION_RULES.forEach(function (rule) {
      if (poolSet.has(rule[0]) && poolSet.has(rule[1])) {
        compCount++;
      }
    });

    const maxStage = Math.min(CONFIG.MAX_STAGE_CAP, Math.max(0, pool.length - 3));

    return {
      totalChars: pool.length,
      singleBodyCount: singleBodyCount,
      nonSingleBodyCount: pool.length - singleBodyCount,
      wordCount: wordCount,
      compCount: compCount,
      maxStage: maxStage
    };
  }

  HM.Data = {
    CONFIG: CONFIG,
    CSV_TEMPLATE_HEADER: CSV_TEMPLATE_HEADER,
    COMPOSITION_RULES: COMPOSITION_RULES,
    decodeCSVBuffer: decodeCSVBuffer,
    loadDataset: loadDataset,
    parseCSVText: parseCSVText,
    getLessonIndex: getLessonIndex,
    getEffectivePool: getEffectivePool,
    getEffectivePoolRange: getEffectivePoolRange,
    getPoolStats: getPoolStats,
    findComposition: findComposition,
    findCompositions: findCompositions,
    findFormedWords: findFormedWords
  };
})(window);
