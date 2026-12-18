// 日本語 / ポルトガル語（ブラジル）の切り替え
(function () {
  'use strict';
  const fmt = (lang, n, digits) => Number(n).toLocaleString(lang === 'pt' ? 'pt-BR' : 'ja-JP', { minimumFractionDigits: digits, maximumFractionDigits: digits });

  const DICT = {
    ja: {
      docTitle: 'ケツ上げトラック製造機',
      title: 'ケツ上げトラック製造機',
      subtitle: '猫のおしり → Caminhão Arqueado（3D）',
      langBtn: 'Português',
      langBtnAria: 'ポルトガル語に切り替える',
      soundOn: '音 ON',
      soundOff: '音 OFF',
      brasilidade: 'ブラジル度',
      angle: 'ケツ角度',
      taps: 'トントン',
      time: 'タイム',
      sec: '秒',
      loading: '3Dの猫を準備中…',
      loadingSub: '毛並みとトラックを組み立てています',
      loadingFail: 'この端末では3D表示を使えませんでした',
      loadingFailSub: 'WebGLが無効になっている可能性があります',
      viewReset: '視点リセット',
      hint: 'おしり（左側）を叩く。手を止めると下がる。ドラッグで回転、2本指でズーム。',
      canvasAria: '3Dの猫。おしりを叩くとケツが上がり、最後にトラックになる。ドラッグで回転できる',
      resTitle: '完成！ケツ上げトラック',
      resSub: 'Caminhão Arqueado：ブラジルで人気の、荷台の後ろを高く上げた改造トラック',
      dtTime: 'タイム',
      dtTaps: 'トントン',
      dtHead: '頭を叩いた',
      dtKick: '猫キック',
      rankLabel: '称号',
      horn: 'クラクション',
      drive: '走らせる',
      retry: 'もう一回',
      cardKick: '猫のおしり → ブラジル',
      cardTitle1: 'ケツ上げ',
      cardTitle2: 'トラック製造機',
      rule1: '猫のおしりをトントンすると、ケツが上がる',
      rule2: '手を止めると、だんだん下がる',
      rule3: '頭を叩くと怒る。連打しすぎると蹴られる',
      rule4: 'ドラッグで回して、好きな角度から見られる',
      start: 'トントン開始',
      soundNote: '音が出ます（マナーモード中は鳴りません）',
      stage0: '猫のおしりをトントンしよう',
      stage1: '…にゃ？',
      stage2: 'ケツが上がってきた',
      stage3: 'エレベーターケツ、発動',
      stage4: '脚が伸びている…？',
      stage5: '肉球がタイヤになった',
      stage6: 'プシュー（サスペンションの音）',
      stage7: '背中が荷台になってきた',
      stage8: 'ブラジルの風を感じる',
      stage9: 'あと少し！叩け！',
      slaps: ['ペチ', 'トン', 'ポン', 'ペチッ', 'トントン', 'パシ'],
      head: ['そこは頭', '顔はやめて', 'シャーッ！', 'おしりはそこじゃない'],
      kickPop: '猫キック！',
      kickMsg: '連打しすぎ！蹴られた',
      back: 'そこは背中',
      miss: 'スカッ',
      dropping: 'ケツが下がっていく…',
      transform: '変形！！！',
      done: '完成！ケツ上げトラック',
      tapTruck: 'トラックを叩くとパァン！',
      honkPop: 'パァァン！',
      drivePop: 'ブォォォン',
      rank1: 'サンパウロ最速の猫叩き',
      rank2: '熟練アルケアード職人',
      rank3: '見習い整備士',
      rank4: 'のんびり猫係',
      rankHead: '（頭を叩きすぎ）',
      rankKick: '（よく蹴られる）',
      newBest: p => `自己ベスト更新！（前回 ${p}秒）`,
      firstClear: 'はじめての完成',
      bestIs: b => `自己ベスト ${b}秒`,
      secs: s => `${s}秒`,
      count: n => `${n}回`
    },
    pt: {
      docTitle: 'Fábrica de Caminhão Arqueado',
      title: 'Fábrica de Caminhão Arqueado',
      subtitle: 'Bumbum de gato → Caminhão Arqueado (3D)',
      langBtn: '日本語',
      langBtnAria: 'Mudar para japonês',
      soundOn: 'Som ON',
      soundOff: 'Som OFF',
      brasilidade: 'Brasilidade',
      angle: 'Ângulo do bumbum',
      taps: 'Tapinhas',
      time: 'Tempo',
      sec: 's',
      loading: 'Preparando o gato 3D…',
      loadingSub: 'Montando o pelo e o caminhão',
      loadingFail: 'Este aparelho não conseguiu mostrar o 3D',
      loadingFailSub: 'O WebGL pode estar desativado',
      viewReset: 'Resetar visão',
      hint: 'Dê tapinhas no bumbum (lado esquerdo). Se parar, ele desce. Arraste para girar e use dois dedos para dar zoom.',
      canvasAria: 'Gato em 3D. Dê tapinhas no bumbum para levantar a traseira; no fim ele vira um caminhão. Arraste para girar',
      resTitle: 'Pronto! Caminhão arqueado',
      resSub: 'Caminhão arqueado: o estilo brasileiro de caminhão com a traseira bem levantada',
      dtTime: 'Tempo',
      dtTaps: 'Tapinhas',
      dtHead: 'Tapas na cabeça',
      dtKick: 'Patadas do gato',
      rankLabel: 'Título',
      horn: 'Buzina',
      drive: 'Acelerar',
      retry: 'Jogar de novo',
      cardKick: 'Bumbum de gato → Brasil',
      cardTitle1: 'Fábrica de',
      cardTitle2: 'Caminhão Arqueado',
      rule1: 'Dê tapinhas no bumbum do gato e ele vai subindo',
      rule2: 'Se você parar, ele vai descendo',
      rule3: 'Bateu na cabeça, o gato fica bravo. Tapinha demais, e ele te dá uma patada',
      rule4: 'Arraste para girar e ver de qualquer ângulo',
      start: 'Começar',
      soundNote: 'Tem som (no modo silencioso, não toca)',
      stage0: 'Dê tapinhas no bumbum do gato',
      stage1: '…miau?',
      stage2: 'O bumbum está subindo',
      stage3: 'Bumbum-elevador ativado!',
      stage4: 'As pernas estão esticando…?',
      stage5: 'As patinhas viraram pneus',
      stage6: 'Pssshhh (barulho da suspensão)',
      stage7: 'As costas estão virando carroceria',
      stage8: 'Sinto o vento do Brasil',
      stage9: 'Falta pouco! Bate!',
      slaps: ['Tap!', 'Pá!', 'Plaft!', 'Tum!', 'Pof!', 'Tapinha!'],
      head: ['Aí é a cabeça', 'Na cara não!', 'Fffff!', 'O bumbum não é aí'],
      kickPop: 'Patada!',
      kickMsg: 'Tapinha demais! Levou uma patada',
      back: 'Aí são as costas',
      miss: 'Errou!',
      dropping: 'O bumbum está descendo…',
      transform: 'Transformação!!!',
      done: 'Pronto! Caminhão arqueado',
      tapTruck: 'Toque no caminhão para buzinar!',
      honkPop: 'FOM FOM!',
      drivePop: 'VRUUUM',
      rank1: 'O tapinha mais rápido de São Paulo',
      rank2: 'Mestre do arqueado',
      rank3: 'Mecânico aprendiz',
      rank4: 'Cuidador de gato sem pressa',
      rankHead: ' (bateu demais na cabeça)',
      rankKick: ' (leva muita patada)',
      newBest: p => `Novo recorde! (antes: ${p} s)`,
      firstClear: 'Primeiro caminhão montado!',
      bestIs: b => `Seu recorde: ${b} s`,
      secs: s => `${s} s`,
      count: n => `${n}`
    }
  };

  function pick() {
    try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'pt' || q === 'ja') return q; } catch (e) {}
    try { const s = localStorage.getItem('ketsuage-lang'); if (s === 'pt' || s === 'ja') return s; } catch (e) {}
    const langs = navigator.languages || [navigator.language || ''];
    return langs.some(l => /^pt\b/i.test(l || '')) ? 'pt' : 'ja';
  }

  const listeners = [];
  const I18N = {
    lang: pick(),
    t(key, ...args) {
      const v = (DICT[I18N.lang] || DICT.ja)[key];
      return typeof v === 'function' ? v(...args) : (v ?? key);
    },
    num(n, digits) { return fmt(I18N.lang, n, digits); },
    apply() {
      document.documentElement.lang = I18N.lang === 'pt' ? 'pt-BR' : 'ja';
      document.title = I18N.t('docTitle');
      document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = I18N.t(el.dataset.i18n); });
      document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', I18N.t(el.dataset.i18nAria)); });
    },
    set(lang) {
      if (lang !== 'pt' && lang !== 'ja') return;
      I18N.lang = lang;
      try { localStorage.setItem('ketsuage-lang', lang); } catch (e) {}
      try {
        const u = new URL(location.href);
        if (lang === 'pt') u.searchParams.set('lang', 'pt'); else u.searchParams.delete('lang');
        history.replaceState(null, '', u.pathname + u.search + u.hash);
      } catch (e) {}
      I18N.apply();
      listeners.forEach(fn => { try { fn(lang); } catch (e) {} });
    },
    toggle() { I18N.set(I18N.lang === 'pt' ? 'ja' : 'pt'); },
    onChange(fn) { listeners.push(fn); }
  };
  window.I18N = I18N;

  function init() {
    I18N.apply();
    document.querySelectorAll('.langBtn').forEach(b => b.addEventListener('click', () => I18N.toggle()));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
