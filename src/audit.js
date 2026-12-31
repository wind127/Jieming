// Compare written quantities independently of order. Avoid floating-point rounding
// or unit conversion. Preserve the original spelling for the review panel.
(() => {
  'use strict';

  const units = new Map();
  for (const group of [
    '% percent 百分比', '‰ 千分比', '个百分点 percentage-point percentage-points',
    'CNY ¥ 元 人民币 人民币元 RMB yuan', 'USD $ 美元 美金 dollars dollar',
    'EUR € 欧元 euro euros', 'GBP £ 英镑', 'JPY 日元 yen', 'HKD 港元 港币',
    'ns 纳秒 nanosecond nanoseconds', 'μs µs us 微秒 microsecond microseconds',
    'ms 毫秒 millisecond milliseconds', 's 秒 秒钟 sec secs second seconds',
    'min 分钟 分 mins minute minutes', 'h 小时 时 hr hrs hour hours',
    'd 天 日 day days', '周 星期 week weeks', '月 个月 month months', '年 year years',
    'kg 千克 公斤 kilogram kilograms', 'g 克 gram grams', 'mg 毫克', 'μg µg 微克',
    't 吨 tonne tonnes', 'lb lbs 磅', 'm 米 公尺 meter meters metre metres',
    'mm 毫米', 'cm 厘米 公分', 'dm 分米', 'km 千米 公里 kilometer kilometers kilometre kilometres',
    'μm µm 微米', 'nm 纳米', 'inches inch 英寸', 'ft 英尺', 'mi 英里 miles mile',
    'm² m2 平米 平方米', 'km² km2 平方公里 平方千米', 'm³ m3 立方米',
    'L l 升 liter liters litre litres', 'mL ml 毫升', '°C ℃ 摄氏度', '°F ℉ 华氏度',
    '° 度', 'km/h 公里/小时', 'm/s 米/秒', 'Hz 赫兹', 'kHz 千赫', 'MHz 兆赫', 'GHz 吉赫',
    'W 瓦 瓦特', 'kW 千瓦', 'MW 兆瓦', 'Wh 瓦时', 'kWh 千瓦时', 'V 伏 伏特', 'A 安培',
    'b bit bits 比特', 'B byte bytes 字节', 'KB 千字节', 'MB 兆字节', 'GB 吉字节',
    'px 像素', 'fps 帧/秒', '人 people person persons', '次 times', '页 page pages',
    '个', '份', '项', '条', '台', '倍', '字', '行', '名', '件', '组', '家', '张',
    'token tokens',
    ...('kB TB PB KiB MiB GiB TiB kb Kb Mb Gb Tb bps kbps Kbps Mbps Gbps Bps KBps MBps GBps ' +
        'kB/s KB/s MB/s GB/s KiB/s MiB/s GiB/s kb/s Mb/s Gb/s K mA mAh Ah mW kV ' +
        'Pa kPa MPa bar rpm dpi dB dBm pt').split(' ')
  ]) {
    const [unit, ...aliases] = group.split(' ');
    for (const spelling of [unit, ...aliases]) units.set(spelling, unit);
  }

  const escape = s => s.replace(/[.*+?^{}$()|[\]\\]/g, '\\$&');
  const alternatives = values => Array.from(values).sort((a, b) => b.length - a.length).map(escape).join('|');
  const space = '[ \\t]{0,8}';
  const latin = Array.from(units.keys()).filter(x => /[a-zA-Z]/.test(x));
  const other = Array.from(units.keys()).filter(x => !/[a-zA-Z]/.test(x));
  const suffix = new RegExp(space + '((?:per cent|percentage points?|' + alternatives(latin) + ')(?![a-zA-Z])|' + alternatives(other) + ')', 'uy');
  const per = new RegExp(space + '(?:/|per[ \\t])' + space +
    '((?:milliseconds?|ms|seconds?|sec|s|minutes?|min|hours?|hr|h|days?|d|weeks?|months?|years?)(?![a-zA-Z])|毫秒|秒|分钟|小时|天|日|周|月|年)', 'uy');
  const magnitude = new RegExp(space + '(万亿|亿|万|hundred|thousand|million|billion|trillion)(?![a-zA-Z])', 'uy');
  const currencies = '人民币|美元|欧元|英镑|日元|港元|US\\$|USD|CNY|RMB|EUR|GBP|JPY|HKD|[$¥€£]';
  const nextAmount = new RegExp(space + '[+-]?[\\d.]', 'uy');
  const numerals = '零〇一二两三四五六七八九十百千';
  const zh = '[' + numerals + ']{1,12}';
  const digit = '(?:\\d{1,2}|[' + numerals + ']{1,3})';
  const enOnes = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ');
  const enTens = 'twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const withTitles = words => alternatives(words.flatMap(x => [x, x[0].toUpperCase() + x.slice(1)]));
  const en = '(?<![a-zA-Z])(?:' + withTitles(enOnes) + '|(?:' + withTitles(enTens) + ')(?:[- ](?:' + withTitles(enOnes.slice(1, 10)) + '))?)(?![a-zA-Z])';
  const months = 'January February March April May June July August September October November December'.split(' ');
  const month = alternatives(months.flatMap(x => [x, x.slice(0, 3)])) + '\\.?';
  const part = '[a-zA-Z\\d-]+(?:\\.[a-zA-Z\\d-]+)*';
  const release = '(?:-' + part + ')?(?:\\+' + part + ')?';
  const number = '(?:(?:\\d{1,3}(?:,\\d{3})+(?!\\d)|\\d+)(?:\\.\\d+)?|\\.\\d+)(?:[eE][+-]?\\d+)?';

  // Structured forms win over individual digits. Bound the optional whitespace
  // so long, malformed fragments can also be scanned in linear time.
  const pattern = [
    '(?:(?<![a-zA-Z])(?:[vV](?:ersion)?)|版本)' + space + '(?<ver>\\d+(?:\\.\\d+)*' + release + ')',
    '(?<year>\\d{4}|[' + numerals + ']{4})' + space + '(?:年|[-/.])' + space +
      '(?<month>' + digit + ')' + space + '(?:月|[-/.])' + space + '(?<day>' + digit + ')(?!\\d)(?:' + space + '[日号])?',
    '(?<cm>' + digit + ')' + space + '月' + space + '(?<cd>' + digit + ')' + space + '[日号]',
    '(?<ambiguous>\\d{1,2}[-/]\\d{1,2}[-/]\\d{4})(?!\\d)',
    '(?<em>' + month + ') +(?<ed>\\d{1,2})(?:st|nd|rd|th)?(?:,? +(?<ey>\\d{4}))?(?!\\d)',
    '(?<de>\\d{1,2})(?:st|nd|rd|th)? +(?<me>' + month + ')(?:,? +(?<ye>\\d{4}))?(?![a-zA-Z])',
    '(?:(?<ampm>上午|下午|晚上|中午|凌晨)' + space + ')?(?<hh>' + digit + ')' +
      '(?::(?<mm>\\d{2})(?::(?<ss>\\d{2}))?|[点时](?<min>' + digit + '(?=分)|半)分?|点(?<oclock>钟)?(?![零〇一二两三四五六七八九\\d])|(?=' + space + '[aApP][mM]\\b))' +
      '(?:' + space + '(?<meridian>[aApP][mM])\\b)?',
    '(?<dotted>\\d+(?:\\.\\d+){2,}' + release + ')',
    '(?:(?<leadingSign>(?<![\\da-zA-Z])[+±-])?(?<prefix>' + currencies + '|百分之|千分之)' + space + ')?' +
      '(?<sign>(?<![\\da-zA-Z])[+±-])?(?<n>' + number + '|' + zh + '(?:点[零〇一二三四五六七八九]+)?|' + en + ')'
  ].join('|');

  function chinese(s) {
    const [whole, fraction] = s.split('点');
    const figures = str => str.replace(/[零〇一二两三四五六七八九]/g, c => '001223456789'[numerals.indexOf(c)]);
    let digits = figures(whole);
    if (/[十百千]/.test(digits)) {
      let count = 0, digit = null;
      for (const c of digits) {
        const scale = {十: 10, 百: 100, 千: 1000}[c];
        if (scale) {
          count += (digit ?? 1) * scale;
          digit = null;
        } else digit = Number(c);
      }
      digits = String(count + (digit ?? 0));
    }
    return digits + (fraction ? '.' + figures(fraction) : '');
  }

  function canonical(s) {
    if (/^[\d.]/.test(s)) return s.replace(/,/g, '').replace(/^\./, '0.').replace('E', 'e');
    if (/^[A-Za-z]/.test(s)) {
      const [a, b] = s.toLowerCase().split(/[- ]/);
      if (enOnes.includes(a)) return String(enOnes.indexOf(a));
      return String((enTens.indexOf(a) + 2) * 10 + (b ? enOnes.indexOf(b) : 0));
    }
    return chinese(s);
  }

  function key(g, text, scanner) {
    if (g.ver || g.dotted) return 'v:' + (g.ver || g.dotted);
    // A trailing four-digit year does not determine month/day order.
    if (g.ambiguous) return 'ambiguous:' + g.ambiguous.replace(/-/g, '/');
    if (g.day || g.cd || g.ed || g.de) {
      const monthName = g.em || g.me;
      const m = monthName ? months.findIndex(x => x.startsWith(monthName.slice(0, 3))) + 1 : +canonical(g.month || g.cm);
      return 'date:' + (g.year ? canonical(g.year) : g.ey || g.ye || '') + '/' + m + '/' + +canonical(g.day || g.cd || g.ed || g.de);
    }
    if (g.hh) {
      if (g.hh === '一' && !g.ampm && !g.min && !g.mm && !g.oclock) return null;
      let h = +canonical(g.hh);
      const mins = g.min === '半' ? 30 : +canonical(g.mm || g.min || '0');
      if (g.meridian || g.ampm) {
        const pm = g.meridian ? /^p/i.test(g.meridian) : /下午|晚上|中午/.test(g.ampm);
        h = h % 12 + (pm ? 12 : 0);
      }
      return 'time:' + h + ':' + mins + ':' + (g.ss || '');
    }
    const take = regex => {
      regex.lastIndex = scanner.lastIndex;
      const match = regex.exec(text);
      if (!match) return '';
      // The second symbol in "$25 £10" belongs to the next amount.
      if (/^[$¥€£]$/.test(match[1]) || (g.prefix && /^[A-Z]{3}$/.test(match[1]))) {
        nextAmount.lastIndex = regex.lastIndex;
        if (nextAmount.test(text)) return '';
      }
      scanner.lastIndex = regex.lastIndex;
      return match[1];
    };
    const multiplier = take(magnitude);
    const unit = take(suffix);
    // Bare number words such as "one" and "一" are too ambiguous in prose.
    if (!g.prefix && !unit && !multiplier && !/^[\d.]/.test(g.n)) return null;
    const prefix = ({百分之: '%', 千分之: '‰', 'US$': 'USD'})[g.prefix] || units.get(g.prefix);
    const tail = unit === 'per cent' ? '%' : unit.startsWith('percentage point') ? '个百分点' : units.get(unit);
    const label = prefix && tail && prefix !== tail ? prefix + '/' + tail : prefix || tail || '';
    const period = take(per);
    const amount = (g.leadingSign || '') + (g.sign || '') + canonical(g.n);
    return [amount, multiplier, period ? label + '/' + units.get(period) : label].join('|');
  }

  function count(raw) {
    const text = raw.replace(/[０-９ａ-ｚＡ-Ｚ％＋．－：／＄]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
      .replace(/[\u00a0\u202f\u3000]/g, ' ').replace(/−/g, '-').replace(/￥/g, '¥');
    const totals = new Map();
    const scanner = new RegExp(pattern, 'gu');
    let match, total = 0;
    while ((match = scanner.exec(text))) {
      const id = key(match.groups, text, scanner);
      if (id === null) continue;
      if (!totals.has(id)) totals.set(id, { value: raw.slice(match.index, scanner.lastIndex), count: 0 });
      totals.get(id).count++;
      total++;
    }
    return {totals, total};
  }

  function difference(a, b) {
    const result = [];
    let repeated = false;
    for (const [id, item] of a) {
      const count = item.count - (b.get(id)?.count || 0);
      if (count <= 0) continue;
      result.push({value: item.value, count});
      // One extra occurrence can still have several equivalent spellings.
      if (item.count > 1) repeated = true;
    }
    return {items: result, unique: !repeated && result.length === 1};
  }

  function review(before, after) {
    const {totals: a, total} = count(before);
    const {totals: b} = count(after);
    const missing = difference(a, b), added = difference(b, a);
    return {
      audit: {missing: missing.items, added: added.items, total},
      uniqueChange: missing.unique && added.unique
    };
  }

  globalThis.JMAudit = (before, after) => review(before, after).audit;
  globalThis.JMAudit.review = review;
})();
