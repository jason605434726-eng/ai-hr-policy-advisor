/* ============================================================
 * AI 员工政策顾问 — 核心逻辑层
 * 检索式（RAG-lite）：只从员工手册原文检索并引用，绝不生成式编造。
 * 库中无明确依据时统一回退提示，由架构保证「不编造」。
 * 本文件 Node 与浏览器双兼容。
 * ============================================================ */
(function (root) {
  'use strict';

  /* ---------- 演示数据：《员工手册》条款库 ---------- */
  /* 虚构公司「青岚科技」，仅用于演示。每条含可引用原文与触发关键词。 */
  var HANDBOOK = {
    company: '青岚科技',
    title: '《青岚科技员工手册》',
    version: 'v2.4（演示数据）',
    clauses: [
      {
        id: '2.1', category: '试用期与转正', title: '试用期与转正',
        content: '正式员工试用期为 3 个月。试用期内双方均可提前 3 日书面提出解除劳动合同。试用期满，由直属主管发起转正评估，考核合格者自试用期满次日起转为正式员工，薪资按转正标准执行。',
        keywords: ['试用期', '转正', '试用', '多久转正', '多久能转正', '什么时候转正', '正式员工', '考核合格', '试用期多长', '试用期多久']
      },
      {
        id: '3.1', category: '工作时间与考勤', title: '工作时间',
        content: '公司实行标准工时制，工作时间为周一至周五 09:00–18:00，其中 12:00–13:00 为午休。每日工作 8 小时，每周工作 40 小时。',
        keywords: ['工作时间', '上班时间', '几点上班', '几点下班', '上下班', '工时', '午休', '作息', '每周工作', '工作几小时']
      },
      {
        id: '3.2', category: '工作时间与考勤', title: '考勤与迟到',
        content: '员工应按时打卡。每月允许 3 次 15 分钟以内的迟到不计违纪；超出部分或迟到超过 15 分钟，每次计为迟到一次，当月累计迟到 3 次以上将影响当月绩效。',
        keywords: ['考勤', '打卡', '迟到', '早退', '旷工', '迟到几次', '迟到会怎样', '没打卡', '忘记打卡']
      },
      {
        id: '4.1', category: '年假', title: '带薪年假',
        content: '员工依法享有带薪年休假。司龄满 1 年不满 10 年，每年 5 天；满 10 年不满 20 年，每年 10 天；满 20 年，每年 15 天。公司另额外赠予每位正式员工每年 2 天「青岚福利假」。年假应在自然年度内休完，未休部分至多结转至次年 3 月底。',
        keywords: ['年假', '带薪年假', '年休假', '休假天数', '几天年假', '多少天年假', '一年有多少假', '福利假', '年假能休几天', '休假']
      },
      {
        id: '4.2', category: '病假', title: '病假',
        content: '员工因病需请假的，应提交二级及以上医院的病假证明。病假期间按当地最低工资标准的 80% 计发病假工资。连续病假超过 3 天的，须附诊断证明并经部门负责人审批。',
        keywords: ['病假', '生病', '病了', '请病假', '病假证明', '病假工资', '看病', '诊断证明', '病假怎么算', '病假需要什么']
      },
      {
        id: '4.3', category: '事假', title: '事假',
        content: '事假为无薪假。请事假须提前 1 个工作日在系统提交申请并经直属主管审批；紧急情况可事后补办，但须在返岗当日完成。事假以小时为最小计算单位，按日薪折算扣减。',
        keywords: ['事假', '请事假', '私事', '无薪假', '事假扣钱', '事假怎么请', '请假办私事', '事假审批']
      },
      {
        id: '4.4', category: '婚假产假', title: '婚假、产假与陪产假',
        content: '婚假 10 天（含法定 3 天）。女员工产假 158 天，难产或多胞胎按规定增加。男员工陪产假 15 天。上述假期均为带薪假，须凭结婚证、出生证明等材料申请。',
        keywords: ['婚假', '产假', '陪产假', '结婚', '生孩子', '生育', '产假多少天', '婚假几天', '陪产', '哺乳假']
      },
      {
        id: '5.1', category: '加班与调休', title: '加班与调休',
        content: '加班须事先经主管审批。工作日加班按 1.5 倍计、休息日加班按 2 倍计、法定节假日加班按 3 倍计，可选择领取加班费或按同等时长调休。调休须在 3 个月内使用完毕，逾期作废。',
        keywords: ['加班', '加班费', '调休', '加班怎么算', '加班工资', '倍数', '加班审批', '周末加班', '节假日加班', '补休']
      },
      {
        id: '6.1', category: '薪酬', title: '薪酬与发薪日',
        content: '工资于每月 15 日发放上一自然月薪资，遇节假日顺延至最近工作日。薪资明细可在内部系统「我的薪酬」中查看。个人所得税由公司代扣代缴。',
        keywords: ['发薪', '发工资', '工资什么时候发', '发薪日', '几号发工资', '工资几号', '几号发', '工资几号发', '工资条', '薪酬', '个税', '扣税', '工资明细']
      },
      {
        id: '6.2', category: '报销', title: '费用报销',
        content: '差旅、办公等费用报销须在费用发生后 30 日内于系统提交，附合规发票与审批单。单笔超过 2000 元的报销需部门负责人及财务双重审批。审批通过后于次月发薪日随工资发放。',
        keywords: ['报销', '报销流程', '怎么报销', '发票', '差旅', '报销额度', '报销审批', '报销多久到账', '费用报销']
      },
      {
        id: '6.3', category: '社保公积金', title: '社保与公积金',
        content: '公司自员工入职当月起依法缴纳五险一金。缴纳基数按上一年度月平均工资核定，每年 7 月调整一次。公积金缴存比例为 12%。',
        keywords: ['社保', '公积金', '五险一金', '社保基数', '公积金比例', '缴纳', '入职缴社保', '保险', '住房公积金']
      },
      {
        id: '7.1', category: '离职', title: '离职流程',
        content: '员工提出离职须提前 30 日书面通知（试用期为 3 日）。需完成工作交接、归还公司资产并办理离职手续。公司将于离职后 15 个工作日内结清工资并出具离职证明。',
        keywords: ['离职', '辞职', '提离职', '离职流程', '提前多久', '离职证明', '工作交接', '辞职报告', '离职手续', '怎么辞职']
      },
      {
        id: '8.1', category: '保密与竞业', title: '保密与竞业限制',
        content: '员工对公司商业秘密、客户信息及技术资料负有保密义务，离职后仍持续有效。签署竞业限制协议的员工，离职后竞业限制期内公司按月支付经济补偿。',
        keywords: ['保密', '竞业', '竞业限制', '商业秘密', '保密协议', '竞业补偿', '泄密', '客户信息']
      },
      {
        id: '9.1', category: '福利', title: '员工福利',
        content: '公司为正式员工提供每年一次免费体检、法定节日礼金、生日福利及年度团建。入职满 1 年可申请补充商业医疗保险。',
        keywords: ['福利', '体检', '节日礼金', '生日', '团建', '商业保险', '补充医疗', '员工福利', '有什么福利']
      }
    ]
  };

  /* ---------- 文本归一化 ---------- */
  function normalize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[\s，。、？！?!,.；;：:（）()【】「」"'\-_/\\]+/g, '');
  }

  /* ---------- 检索：对每条条款打分 ---------- */
  function scoreClause(query, clause) {
    var q = normalize(query);
    if (!q) return 0;
    var score = 0;
    var hits = [];
    for (var i = 0; i < clause.keywords.length; i++) {
      var kw = normalize(clause.keywords[i]);
      if (kw && q.indexOf(kw) !== -1) {
        // 更长、更具体的关键词权重更高
        score += Math.max(1, kw.length);
        hits.push(clause.keywords[i]);
      }
    }
    clause._hits = hits;
    return score;
  }

  /* ---------- 应答：检索 → 原文引用 / 回退 ---------- */
  var FALLBACK = '该问题暂未收录，请联系 HR 进一步确认。';

  function answer(query) {
    var ranked = HANDBOOK.clauses
      .map(function (c) {
        var s = scoreClause(query, c);
        return { clause: c, score: s, hits: (c._hits || []).slice() };
      })
      .filter(function (r) { return r.score > 0; })
      .sort(function (a, b) { return b.score - a.score; });

    if (ranked.length === 0) {
      return {
        matched: false,
        text: FALLBACK,
        clause: null,
        citation: null,
        related: []
      };
    }

    var top = ranked[0];
    // 相关条款：分数达到首条 60% 以上的其他条款，至多 1 条
    var related = ranked.slice(1)
      .filter(function (r) { return r.score >= top.score * 0.6; })
      .slice(0, 1)
      .map(function (r) {
        return { id: r.clause.id, title: r.clause.title };
      });

    return {
      matched: true,
      text: '根据' + HANDBOOK.title + '的规定：' + top.clause.content,
      clause: {
        id: top.clause.id,
        title: top.clause.title,
        category: top.clause.category,
        content: top.clause.content
      },
      citation: '依据：' + HANDBOOK.title + '第 ' + top.clause.id + ' 条《' + top.clause.title + '》',
      related: related
    };
  }

  var API = {
    HANDBOOK: HANDBOOK,
    FALLBACK: FALLBACK,
    normalize: normalize,
    answer: answer
  };

  /* 双导出 */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  } else {
    root.PolicyAdvisor = API;
  }
})(typeof window !== 'undefined' ? window : this);
