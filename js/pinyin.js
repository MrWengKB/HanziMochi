(function (global) {
  'use strict';

  const HM = (global.HM = global.HM || {});

  const TONE_MAP = {
    'ā': 'a', 'á': 'a', 'ǎ': 'a', 'à': 'a',
    'ō': 'o', 'ó': 'o', 'ǒ': 'o', 'ò': 'o',
    'ē': 'e', 'é': 'e', 'ě': 'e', 'è': 'e',
    'ī': 'i', 'í': 'i', 'ǐ': 'i', 'ì': 'i',
    'ū': 'u', 'ú': 'u', 'ǔ': 'u', 'ù': 'u',
    'ǖ': 'ü', 'ǘ': 'ü', 'ǚ': 'ü', 'ǜ': 'ü',
    'ń': 'n', 'ň': 'n', 'ǹ': 'n', 'ḿ': 'm',
    'v': 'ü'
  };

  // Ordered with two-letter initials first so zh/ch/sh match before z/c/s
  const INITIALS = [
    'zh', 'ch', 'sh',
    'b', 'p', 'm', 'f', 'd', 't', 'n', 'l',
    'g', 'k', 'h', 'j', 'q', 'x', 'r',
    'z', 'c', 's', 'y', 'w'
  ];

  /**
   * Remove Mandarin tone marks and normalize to lowercase ASCII + ü.
   */
  function stripTones(raw) {
    if (!raw || typeof raw !== 'string') return '';
    let out = '';
    const lower = raw.trim().toLowerCase();
    for (let i = 0; i < lower.length; i++) {
      const ch = lower[i];
      out += TONE_MAP[ch] || ch;
    }
    return out.replace(/[^a-zü]/g, '');
  }

  /**
   * Parse a pinyin syllable into { initial, final } (both toneless).
   * Matches standard elementary Mandarin pinyin teaching conventions and hanzilist.csv:
   * - Zero-initial syllables (a, an, ai, e, er, en, o, ou) return initial = ''
   * - j/q/x/y + u* normalizes u -> ü (ju -> ü, yuan -> üan, yue -> üe, yun -> ün)
   * - y- syllables normalize (yi -> i, ya -> ia, ye -> ie, you -> iu, yong -> iong)
   * - w- syllables normalize (wu -> u, wa -> ua, wo -> uo, wei -> ui, wen -> un)
   */
  function parsePinyin(raw) {
    const s = stripTones(raw);
    if (!s) return { initial: '', final: '' };

    let initial = '';
    let rest = s;
    for (let i = 0; i < INITIALS.length; i++) {
      const ini = INITIALS[i];
      if (s.startsWith(ini)) {
        initial = ini;
        rest = s.slice(ini.length);
        break;
      }
    }

    if (initial === 'j' || initial === 'q' || initial === 'x') {
      if (rest.startsWith('u')) {
        rest = 'ü' + rest.slice(1);
      }
    } else if (initial === 'y') {
      if (rest === 'i' || rest === 'in' || rest === 'ing') {
        // already normalized: yi -> i, yin -> in, ying -> ing
      } else if (rest.startsWith('u')) {
        rest = 'ü' + rest.slice(1);
      } else if (rest === 'ou') {
        rest = 'iu';
      } else if (rest === 'ong') {
        rest = 'iong';
      } else if (rest) {
        rest = 'i' + rest;
      }
    } else if (initial === 'w') {
      if (rest === 'u') {
        // wu -> u
      } else if (rest === 'ei') {
        rest = 'ui';
      } else if (rest === 'en') {
        rest = 'un';
      } else if (rest) {
        rest = 'u' + rest;
      }
    }

    return { initial: initial, final: rest };
  }

  /**
   * Check whether two character entries share any non-empty initial.
   * Returns the matched initial string or null.
   */
  function findSharedInitial(charA, charB) {
    if (!charA || !charB) return null;
    const setA = charA.initials || [];
    const setB = charB.initials || [];
    for (let i = 0; i < setA.length; i++) {
      const ini = setA[i];
      if (ini && setB.indexOf(ini) !== -1) {
        return ini;
      }
    }
    return null;
  }

  // Equivalent rhyme groups:
  // - iu (= iou) ~ ou, ui (= uei) ~ ei, un (= uen) ~ en: 虽然韵母表里有 iu/ui/un，但本质是 iou/uei/uen 的缩写，故与 ou/ei/en 同韵。
  // - ai/uai, ao/iao, an/ian/uan/üan, ang/iang/uang, ong/iong: 带介音的复合/鼻韵母，按韵腹韵尾同韵。
  // - uo、ie、üe(yue) 在小学韵母表中作为独立韵母教学，故单独计算，不与其他韵母合并。
  const FINAL_RHYME_GROUP = {
    'iu': 'ou', 'ou': 'ou',
    'ui': 'ei', 'ei': 'ei',
    'un': 'en', 'en': 'en',
    'ai': 'ai', 'uai': 'ai',
    'ao': 'ao', 'iao': 'ao',
    'an': 'an', 'ian': 'an', 'uan': 'an', 'üan': 'an',
    'ang': 'ang', 'iang': 'ang', 'uang': 'ang',
    'ong': 'ong', 'iong': 'ong'
  };

  function getFinalRhymeKey(fin) {
    if (!fin) return '';
    return FINAL_RHYME_GROUP[fin] || fin;
  }

  /**
   * Check whether two character entries share any non-empty final
   * (including equivalent rhymes: iu≈ou, ui≈ei, un≈en).
   * Returns the matched final label or null.
   */
  function findSharedFinal(charA, charB) {
    if (!charA || !charB) return null;
    const setA = charA.finals || [];
    const setB = charB.finals || [];
    for (let i = 0; i < setA.length; i++) {
      const finA = setA[i];
      if (!finA) continue;
      const keyA = getFinalRhymeKey(finA);
      for (let j = 0; j < setB.length; j++) {
        const finB = setB[j];
        if (!finB) continue;
        if (keyA === getFinalRhymeKey(finB)) {
          return finA === finB ? finA : (finA + '≈' + finB);
        }
      }
    }
    return null;
  }

  HM.Pinyin = {
    stripTones: stripTones,
    parsePinyin: parsePinyin,
    getFinalRhymeKey: getFinalRhymeKey,
    findSharedInitial: findSharedInitial,
    findSharedFinal: findSharedFinal
  };
})(window);
