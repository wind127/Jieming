// Original UTF-16 offsets are also textarea selection offsets. No normalization
// before matching, so a round-trip can preserve spacing and punctuation.
(() => {
  'use strict';

  const v4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  function ipv4(value) {
    return v4.test(value) && value.split('.').every(x => Number(x) <= 255);
  }

  // Names must first be introduced in an explicit context. A short prefix
  // tree finds subsequent mentions without rescanning the document per name.
  function people(text, add) {
    const names = new Map();
    const label = /(?:联系人(?:姓名)?|负责人(?:姓名)?|收件人|发件人|申请人|经办人|对接人|收货人|姓名|签名|主讲人|受访者|作者|抄送人|项目经理|客户经理|(?:\b(?:contact(?: person)?|full[ _-]?name|name|owner|recipient|author|assignee)\b(?=[\s"']*[=:：])))["'”]?[ \t]*(?:(?:是|为)?[：:=]|是|为)?[ \t]*["'“‘【\x60]?/gi;
    const chinese = /^([\p{Script=Han}]{2,4}?)(?=$|[^\p{Script=Han}]|请|会在|会于|负责|发送|发来|确认|整理|审核|签收|收到|您好|先生|女士|老师|同学|电话|邮箱|手机|联系|提交|表示|跟进|提供|已|的|和|与|在|于|说|把|给|来|是|将|需|进行|明天|今天|昨天)/u;
    const latin = /^[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]{1,24}(?:[-'][A-Z]?[a-z]{1,20})?(?:[ \t]+(?:[A-Z]\.[ \t]+)?[A-ZÀ-ÖØ-Þ][a-zà-öø-ÿ]{1,24}(?:[-'][A-Z]?[a-z]{1,20})?){0,2}(?![a-zA-Z@_\d-]|\.\w)/;
    // A field delimiter also admits uncommon surnames. Unpunctuated prose
    // ("负责人配合", "联系人有误") needs an extra signal.
    const surname = /^[丁万上丛严乐乔习于云井仇付令仲任伍伏何余侯俞倪傅元全兰关冯凌凝凤刘劳包区华卓单南卜卢卫古史叶司吉向吕吴周和唐喻夏奚姚姜娄孔孙孟季宁安宋宗宣宫容封尉尤尹屈屠岑岚岳崔嵇左帅席常平庄应庞康廉廖张彭徐慕戈戎成戚戴房支文方施时昌明易晁晏景曲曹曾朱李杜杨杭林柏柯柳柴栗梁梅樊欧武段殷毕毛水江池汤汪沈沙洪温游滑滕潘熊狄王甄甘田申白皮盛瞿石祁祖祝禹秦程穆窦章童符管米纪缪罗羊翁翟聂肖胡胥臧舒艾芮花苏苗范茅茹荀荆荣莫萧葛董蒋蒲蓝蔡薛虞袁裘裴褚覃解詹许谈谢谭贝贡贲费贺贾赖赵路车辛边连迟邓邝邢邬邰邱邴邵邹郁郎郑郝郭金钟钱闫闵闻阎阚阮阳阿陆陈陶隋雷霍靳韦韩项顾颜饶马骆高魏鲁鲍黄黎齐龍龙龚]/;
    const reject = /^(?:暂无|暂未|未知|未填|未定|未设|未指|待定|待补|待填|待确|待指|待分|待通|不详|不明|不限|没有|一名|应该|如何|请|需要|负责|确认|信息|相关|签字|联系方式|联系|电话|座机|地址|手机|号码|邮箱|姓名|名称|邮件|项目|部门|团队|公司|研发|产品|设计|技术|业务|同事|经理|老师|用户|本次|安排|提交|审核|意见|变更|您好|你好|保密|明天|今天|昨天|更新|执行|处理|修改|查看|沟通|名单|本人|自己|未知姓名|不存在|测试|示例|Unknown\b|None\b|Null\b|Admin\b|Example\b|Team\b|Support\b|Test\b|Project\b)|(?:小组|部门|团队|公司|经理|负责|项目|中心|管理|人员|信息|电话|邮箱|名字|同事|同学|主任|老师|客户|确认|处理|签名|签字|联系|审核|填写|不详|待定|如下|配置|列表|方式|表格|未定|资料|工作|变更|缺失|时间|为空|地址|岗位|错误|不变|安排|开会)$/;
    for (const m of text.matchAll(label)) {
      const tail = text.slice(m.index + m[0].length, m.index + m[0].length + 180);
      const value = chinese.exec(tail)?.[1] || latin.exec(tail)?.[0];
      if (!value || reject.test(value)) continue;
      const isLatin = /^[A-ZÀ-ÖØ-Þ]/.test(value);
      if (!isLatin && !surname.test(value) && !/[：:=]/.test(m[0])) continue;
      let node = names;
      for (let i = 0; i < value.length; i++) {
        if (!node.has(value[i])) node.set(value[i], new Map());
        node = node.get(value[i]);
      }
      node.kind = isLatin ? 'latin' : 'han';
    }
    if (!names.size) return;
    for (let i = 0; i < text.length; i++) {
      let node = names;
      let end = i;
      for (let j = i; j < text.length && (node = node.get(text[j])); j++) {
        if (node.kind === 'han' || (node.kind === 'latin' &&
            !/[a-zA-Z\d_]/.test(text[i - 1] || '') && !/[a-zA-Z\d_]/.test(text[j + 1] || ''))) {
          end = j + 1;
        }
      }
      if (end > i) add(i, end, 'person');
    }
  }

  function network(text, add) {
    // Parse authority and path separately. Preserve public links, but include
    // the whole URL when it contains credentials or points to a local service.
    for (const m of text.matchAll(/\b[a-z][a-z\d+.-]{1,22}:\/\/[^\s<>"'“”‘’\x60，。；！？、（）【】]+/gi)) {
      let n = m[0].length;
      while (n && /[),.;!?}]/.test(m[0][n - 1])) n--;
      const url = m[0].slice(0, n);
      const authority = url.slice(url.indexOf('//') + 2).split(/[/?#]/, 1)[0];
      const host = authority.replace(/:\d+$/, '').toLowerCase();
      if (authority.includes('@')) add(m.index, m.index + url.length, 'secret');
      else if (ipv4(host) || /^[\w-]+$/.test(host) ||
          /\.(?:local|lan|internal|intranet|corp|home\.arpa|localdomain|localhost)\.?$/.test(host) ||
          /^\[(?:::1|f[cd][\da-f]{2}:[\da-f:]+|fe[89ab][\da-f]:[\da-f:]+)\]$/.test(host)) {
        add(m.index, m.index + url.length, 'ip');
      }
    }
    for (const m of text.matchAll(/(?<![\w.])(?:\d{1,3}\.){3}\d{1,3}(?!\d|\.\d)/g)) {
      if (ipv4(m[0])) add(m.index, m.index + m[0].length, 'ip');
    }
    for (const m of text.matchAll(/(?<![\w@.-])(?:[\w-]+\.)+(?:local|lan|internal|intranet|corp|home\.arpa|localdomain|localhost)\b/gi)) {
      add(m.index, m.index + m[0].length, 'ip');
    }
  }

  // Quoting establishes an unambiguous end. For unquoted paths, keep spaces
  // inside a directory or filename, stopping before prose or another field.
  function paths(text, add) {
    const roots = /(?<![A-Za-z0-9])(?:[A-Za-z]:[\\/](?!\/)|\\\\(?:\?\\(?:[A-Za-z]:\\|UNC\\)|[^\\/:*?"<>|\s]+\\)|~\/|\/(?:Users|home|root|mnt)\/)/gi;
    const quotes = { '"': '"', "'": "'", '“': '”', '‘': '’', '\x60': '\x60', '《': '》', '「': '」' };
    const stop = /[\r\n\t"'“”‘’\x60<>|，。：；！？、《》「」【】,;!?*:]/;
    // A decimal version inside "v1.0 项目" is not a file extension.
    const extension = /\.[a-zA-Z][a-zA-Z\d]{0,9}$/;
    let m;
    while ((m = roots.exec(text))) {
      const start = m.index;
      const rootEnd = roots.lastIndex;
      const quoted = quotes[text[start - 1]];
      let end = rootEnd;
      while (end < text.length) {
        const c = text[end];
        if (quoted) {
          if (c === quoted || c === '\r' || c === '\n') break;
        } else {
          if (stop.test(c)) break;
          if (/\s/.test(c)) {
            const next = text.slice(end + 1, end + 257);
            if (/^(?:\s|[A-Za-z]:|\\\\|~\/|\/|\w+@)/.test(next) ||
                /^[^\\/]*\s[\\/]/.test(next) ||
                extension.test(text.slice(Math.max(start, end - 11), end)) ||
                !/^[^:：\r\n\t@=<>|，。；！？、;"'\x60]*?(?:[\\/]|[.][a-zA-Z\d]{1,10}(?!\w))/.test(next)) break;
          }
          if (/[\u3400-\u9fff]/.test(c) && extension.test(text.slice(Math.max(start, end - 11), end)) &&
              !/^[^\s，。；、'"<>|：:]*[\\/]/.test(text.slice(end, end + 256))) break;
        }
        end++;
      }
      roots.lastIndex = end;
      if (end <= rootEnd) continue;
      if (!quoted) while (end > rootEnd && /[.\s]/.test(text[end - 1])) end--;
      let value = text.slice(start, end);
      if (!quoted) {
        for (const [left, right] of [['(', ')'], ['（', '）'], ['[', ']'], ['{', '}']]) {
          if (value.endsWith(right) && value.split(right).length > value.split(left).length) value = value.slice(0, -1);
        }
      }
      if (value.length > m[0].length) add(start, start + value.length, 'path');
    }
  }

  function secrets(text, add, scan) {
    const begin = /-----BEGIN (?:[A-Z0-9-]+ ){0,4}PRIVATE KEY-----/g;
    let block;
    while ((block = begin.exec(text))) {
      const close = block[0].replace('BEGIN', 'END');
      const pos = text.indexOf(close, begin.lastIndex);
      begin.lastIndex = pos < 0 ? text.length : pos + close.length;
      add(block.index, begin.lastIndex, 'secret');
    }
    scan('secret', /(?<![a-zA-Z\d])(?:sk[-_]|rk_(?:test|live)_|gh[pousr]_|github_pat_|glpat-|xox[baprs]-|npm_|hf_|AIza|AKIA|ASIA|pypi-|ya29\.|whsec_|SG\.)[\w-]{8,}(?:\.[\w-]+)*={0,2}/g);
    scan('secret', /\beyJ[\w-]{3,}\.[\w-]{3,}\.[\w-]{3,}/g);
    scan('secret', /(?:\bBearer|(?:\bAuthorization[ \t]*[：:=][ \t]*Basic))[ \t]+([a-z\d_+.~\/=-]+)/gi);
    // A Cookie header may contain several semicolon-separated credentials.
    // A quoted JSON value is handled below so adjacent properties survive.
    scan('secret', /(?:\b(?:set-)?cookie|Cookie值)["']?[ \t]*[:：=][ \t]*([^\s"'“‘\x60][^\r\n]*)/gi);

    const label = /(?:api[-_ ]?key|access[-_ ]?key(?:[-_ ]?(?:id|secret))?|private[-_ ]?key|token|secret(?:[-_ ]?key)?|password|passwd|pwd|passphrase|auth(?:orization)?|session[-_ ]?id|client[-_ ]?key|signature|cookie值?|密钥|密码|口令|令牌|凭证)["'”]?[ \t]*(?:[:=：]|是|为)[ \t]*(?:(?:bearer|basic)[ \t]+)?/gi;
    const quoted = { '"': '"', "'": "'", '“': '”', '‘': '’', '\x60': '\x60' };
    let m;
    while ((m = label.exec(text))) {
      let start = label.lastIndex;
      const quote = quoted[text[start]];
      if (quote) start++;
      let end = start;
      while (end < text.length && text[end] !== '\r' && text[end] !== '\n') {
        if (quote) {
          if (text[end] === quote) break;
          if (text[end] === '\\' && end + 1 < text.length) end++;
        } else if (/[\s,;"'\x60<>“”‘’，。；、）】]/.test(text[end]) ||
            (text[end] === '&' && /^&[\w.-]+=/.test(text.slice(end, end + 128)))) break;
        end++;
      }
      if (end > start) add(start, end, 'secret');
      label.lastIndex = end;
    }
  }

  globalThis.JMDetect = function JMDetect(text) {
    const matches = [];
    function add(start, end, type) {
      matches.push({ start, end, type });
    }
    // Optional capture isolates a value from its label.
    function scan(type, pattern) {
      for (const m of text.matchAll(pattern)) {
        const end = m.index + m[0].length;
        add(end - (m[1] || m[0]).length, end, type);
      }
    }

    scan('email', /(?<![\w%+.-]|[\w%+.-]')[\w%+-]+(?:[.'][\w%+-]+)*@(?:[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?\.)+[a-z]{2,63}(?![a-z\d-])/gi);
    scan('phone', /(?<!\d)(?:(?:\+?86|0086|\(\+?86\)|（\+?86）)[ \t-]?)?1[3-9]\d(?:[ \t‐‑–—-]?\d){8}(?!\d)/g);
    scan('phone', /(?<!\d)(?:(?:\+86|0086)[ -]?)?(?:\(?0(?:10|2\d|[3-9]\d{2})\)?|（0(?:10|2\d|[3-9]\d{2})）)[ -]?\d{3,4}[ -]?\d{4}(?:[-转]\d{1,6})?(?!\d)/g);
    scan('phone', /(?<![\d.])\+[1-9](?:[ \t.-]?\(?\d\)?){7,14}(?!\d)/g);
    scan('id', /(?<!\d)\d{6}[ -]?(?:18|19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[ -]?\d{3}[\dXx](?!\d)/g);
    scan('id', /(?:身份证(?:件)?|证件|护照|银行卡|信用卡|社保卡|工号|学号)(?:号(?:码)?)?["'”]?(?:[ \t]*[:=：])?[ \t]*["'“]?([a-z\d-]{4,30})\b/gi);
    scan('id', /(?:银行卡|信用卡)(?:号(?:码)?)?(?:[ \t]*[:=：])?[ \t]*(\d(?:[ -]?\d){12,18})\b/g);
    people(text, add);
    network(text, add);
    paths(text, add);
    secrets(text, add, scan);

    // Prefer full same-type spans. Preserve cross-type intersections for the
    // policy layer (e.g. an IP and a password inside a single connection URL).
    const seen = new Map();
    return matches.sort((a, b) => a.start - b.start || b.end - a.end).filter(m => {
      if (m.end <= (seen.get(m.type) || 0)) return false;
      seen.set(m.type, m.end);
      return true;
    });
  };
})();
