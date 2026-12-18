(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  const CONFIG = {
    GROWTH_PER_LEVEL: 10,
    GROWTH_PER_SLOT: 3,
    WORD_BONUS: 2,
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
    // Exact component combinations
    ['日', '月', '明'], ['女', '子', '好'], ['田', '力', '男'], ['小', '大', '尖'],
    ['口', '十', '叶'], ['日', '十', '早'], ['日', '生', '星'], ['日', '寸', '时'],
    ['日', '青', '晴'], ['日', '西', '晒'], ['日', '音', '暗'], ['门', '口', '问'],
    ['门', '日', '间'], ['门', '人', '闪'], ['门', '木', '闲'], ['门', '市', '闹'],
    ['门', '耳', '闻'], ['木', '子', '李'], ['木', '目', '相'], ['木', '广', '床'],
    ['木', '几', '机'], ['木', '对', '树'], ['木', '交', '校'], ['木', '支', '枝'],
    ['木', '公', '松'], ['木', '反', '板'], ['木', '奇', '椅'], ['木', '羊', '样'],
    ['禾', '口', '和'], ['禾', '日', '香'], ['禾', '中', '种'], ['口', '马', '吗'],
    ['口', '巴', '吧'], ['口', '斤', '听'], ['口', '少', '吵'], ['口', '牙', '呀'],
    ['口', '下', '吓'], ['口', '贝', '员'], ['口', '虫', '虽'], ['口', '合', '哈'],
    ['口', '天', '吞'], ['口', '阿', '啊'], ['口', '力', '加'], ['口', '牛', '告'],
    ['女', '马', '妈'], ['女', '也', '她'], ['女', '古', '姑'], ['女', '口', '如'],
    ['女', '台', '始'], ['女', '生', '姓'], ['女', '西', '要'], ['父', '巴', '爸'],
    ['土', '也', '地'], ['土', '皮', '坡'], ['土', '成', '城'], ['山', '鸟', '岛'],
    ['王', '元', '玩'], ['王', '见', '现'], ['王', '求', '球'], ['王', '里', '理'],
    ['手', '目', '看'], ['目', '青', '睛'], ['目', '争', '睁'], ['石', '皮', '破'],
    ['石', '更', '硬'], ['雨', '田', '雷'], ['雨', '路', '露'], ['米', '立', '粒'],
    ['米', '分', '粉'], ['米', '斗', '料'], ['米', '青', '精'], ['虫', '工', '虹'],
    ['虫', '马', '蚂'], ['虫', '文', '蚊'], ['虫', '下', '虾'], ['火', '丁', '灯'],
    ['火', '少', '炒'], ['火', '考', '烤'], ['火', '因', '烟'], ['火', '一', '灭'],
    ['足', '包', '跑'], ['足', '各', '路'], ['足', '失', '跌'], ['足', '采', '踩'],
    ['足', '易', '踢'], ['足', '尊', '蹲'], ['马', '奇', '骑'], ['车', '专', '转'],
    ['车', '两', '辆'], ['车', '交', '较'], ['鱼', '羊', '鲜'], ['羊', '大', '美'],
    ['云', '力', '动'], ['工', '力', '功'], ['田', '心', '思'], ['大', '田', '奋'],
    ['大', '可', '奇'], ['一', '大', '天'], ['又', '寸', '对'], ['又', '鸟', '鸡'],
    ['又', '关', '观'], ['立', '日', '音'], ['立', '里', '童'], ['立', '木', '亲'],
    ['广', '丁', '厅'], ['广', '坐', '座'], ['户', '方', '房'], ['户', '羽', '扇'],
    ['厂', '则', '厕'], ['身', '寸', '射'], ['而', '寸', '耐'], ['古', '月', '胡'],
    ['月', '半', '胖'], ['月', '土', '肚'], ['月', '退', '腿'], ['心', '相', '想'],
    ['心', '今', '念'], ['心', '音', '意'], ['心', '因', '恩'], ['心', '原', '愿'],
    ['心', '你', '您'], ['心', '非', '悲'], ['耳', '总', '聪'], ['青', '争', '静'],
    ['自', '心', '息'], ['八', '刀', '分'], ['人', '云', '会'], ['人', '王', '全'],
    ['十', '买', '卖'], ['加', '贝', '贺'], ['壮', '衣', '装'], ['代', '衣', '袋'],
    ['走', '干', '赶'], ['走', '己', '起'], ['竹', '毛', '笔'], ['竹', '干', '竿'],
    ['竹', '龙', '笼'], ['竹', '快', '筷'], ['竹', '相', '箱'],
    // Primary-school radical equivalents (亻/氵/扌/忄/讠/钅/衤)
    ['人', '木', '休'], ['人', '本', '体'], ['人', '也', '他'], ['人', '十', '什'],
    ['人', '主', '住'], ['人', '立', '位'], ['人', '半', '伴'], ['人', '火', '伙'],
    ['人', '白', '伯'], ['人', '山', '仙'], ['人', '子', '仔'], ['人', '分', '份'],
    ['人', '言', '信'], ['人', '更', '便'], ['人', '象', '像'], ['人', '到', '倒'],
    ['人', '故', '做'], ['人', '衣', '依'], ['人', '直', '值'], ['人', '寸', '付'],
    ['人', '两', '俩'], ['人', '专', '传'],
    ['水', '可', '河'], ['水', '去', '法'], ['水', '每', '海'], ['水', '羊', '洋'],
    ['水', '胡', '湖'], ['水', '青', '清'], ['水', '少', '沙'], ['水', '舌', '活'],
    ['水', '先', '洗'], ['水', '包', '泡'], ['水', '永', '泳'], ['水', '票', '漂'],
    ['水', '目', '泪'], ['水', '主', '注'], ['水', '气', '汽'], ['水', '干', '汗'],
    ['水', '也', '池'], ['水', '十', '汁'], ['水', '由', '油'], ['水', '鱼', '渔'],
    ['水', '林', '淋'], ['水', '吉', '洁'], ['水', '难', '滩'],
    ['手', '巴', '把'], ['手', '丁', '打'], ['手', '白', '拍'], ['手', '夫', '扶'],
    ['手', '立', '拉'], ['手', '合', '拾'], ['手', '包', '抱'], ['手', '末', '抹'],
    ['手', '非', '排'], ['手', '爪', '抓'], ['手', '斤', '折'], ['手', '是', '提'],
    ['手', '足', '捉'], ['手', '皮', '披'], ['手', '般', '搬'], ['手', '劳', '捞'],
    ['手', '军', '挥'], ['手', '齐', '挤'], ['手', '巨', '拒'],
    ['心', '青', '情'],
    ['言', '舌', '话'], ['言', '午', '许'], ['言', '寸', '讨'], ['言', '十', '计'],
    ['言', '己', '记'], ['言', '上', '让'], ['言', '果', '课'], ['言', '井', '讲'],
    ['言', '青', '请'], ['言', '射', '谢'], ['言', '只', '识'], ['言', '卖', '读'],
    ['言', '迷', '谜'], ['言', '义', '议'], ['言', '吴', '误'], ['言', '正', '证'],
    ['言', '平', '评'], ['言', '司', '词'],
    ['金', '中', '钟'], ['金', '失', '铁'], ['金', '十', '针'], ['金', '同', '铜'],
    ['衣', '皮', '被'], ['衣', '卜', '补'], ['衣', '末', '袜']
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

  // Build bidirectional composition lookup map: key = sorted pair "A|B" -> C
  const compositionMap = new Map();
  COMPOSITION_RULES.forEach(function (rule) {
    const a = rule[0];
    const b = rule[1];
    const c = rule[2];
    const key = a < b ? a + '|' + b : b + '|' + a;
    if (!compositionMap.has(key)) {
      compositionMap.set(key, c);
    }
  });

  /**
   * Look up if characters a and b can combine into a new character C.
   * Bidirectional and returns C or null.
   */
  function findComposition(a, b) {
    if (!a || !b || a === b) return null;
    const key = a < b ? a + '|' + b : b + '|' + a;
    return compositionMap.get(key) || null;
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
   * Get effective character pool up to and including (grade, lesson).
   */
  function getEffectivePool(dataset, grade, lesson) {
    const key = grade + '|' + lesson;
    const maxIdx = dataset.lessonOrderMap.has(key)
      ? dataset.lessonOrderMap.get(key)
      : dataset.entries.length;
    return dataset.entries.filter(function (entry) {
      return entry.lessonIndex <= maxIdx;
    });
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

    return {
      totalChars: pool.length,
      singleBodyCount: singleBodyCount,
      wordCount: wordCount,
      compCount: compCount
    };
  }

  HM.Data = {
    CONFIG: CONFIG,
    COMPOSITION_RULES: COMPOSITION_RULES,
    loadDataset: loadDataset,
    parseCSVText: parseCSVText,
    getEffectivePool: getEffectivePool,
    getPoolStats: getPoolStats,
    findComposition: findComposition,
    findFormedWords: findFormedWords
  };
})(window);
