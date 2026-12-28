import React, { lazy, Suspense, useState, useEffect } from 'react';
import BonusRoundAd from './components/BonusRoundAd';
import ShareMenu from './components/ShareMenu';
import AgeGate from './components/AgeGate';
import TabBar, { Tab } from './components/TabBar';
import { motion } from 'framer-motion';
import { Btn, Sheet, LEVELS, LEVEL_LINE, LEVEL_VAR, levelLabel } from './components/ui';
import { dur, ease } from './utils/motion';
import { EditionPicker, PlayerSetup } from './screens/PlayScreens';
import GameScreen from './screens/GameScreen';
import GroupQuestion from './screens/GroupQuestion';
import { NewPlayer } from './components/PlayersSheet';
import EndScreen, { Ended } from './screens/EndScreen';
import BottleScreen from './screens/BottleScreen';
import { BOTTLE_PATH, BottlePhase, GameMode, Tally, Twist, onBottlePath, pickTwist, pickType } from './utils/bottle';
import { GameLevel, GameTheme, Player, Question } from './types';
import { isValidInteraction, withInto } from './utils/interactionRules';
import { Pace, canHeat, freshPace, isOver, levelProgress, nextLevel, nextStep } from './utils/pace';
import { hasPartnerDare, selectQuestion, selectCard, selectBottleCard, resetSeenQuestions, getSeenQuestions, setSeenQuestions } from './utils/questionSelector';
import { GroupAsk, loadGame, saveGame, clearGame } from './utils/gameSession';
import CookieBanner from './components/CookieBanner';
import SnowOverlay from './components/SnowOverlay';
import XmasDecor from './components/XmasDecor';
import { isAdFree } from './utils/adFree';
import { confirmAdFreeFromUrl } from './utils/checkout';
import { isXmasActive } from './utils/xmas';

const restored = loadGame();
if (restored) setSeenQuestions(restored.seen);
import { usePlace } from './utils/geo';
import { useNewDeals } from './utils/deals';
import { track } from './utils/analytics';
import { flushReports } from './utils/reports';
import { questions, loadQuestions } from './data/questions';
import { AGENDA_PATH, onAgendaPath } from './utils/events';
import { openAdd } from './utils/organiser';


// Los geladen, zodat het spel zelf sneller start; na de start alvast op de achtergrond opgehaald
const loadAgenda = () => import('./screens/Agenda');
const loadDealsScreen = () => import('./screens/Deals');
const loadMore = () => import('./screens/More');
const Agenda = lazy(loadAgenda);
const Deals = lazy(loadDealsScreen);
const More = lazy(loadMore);
setTimeout(() => { [loadAgenda, loadDealsScreen, loadMore].forEach(load => load().catch(() => { /* opnieuw bij openen */ })); }, 4000);

const App: React.FC = () => {
  const [ageConfirmed, setAgeConfirmed] = useState<boolean>(() => {
    try { return localStorage.getItem('age_confirmed') === '1'; } catch { return false; }
  });
  const [adFree, setAdFreeFlag] = useState(isAdFree());
  useEffect(() => { confirmAdFreeFromUrl().then(() => setAdFreeFlag(isAdFree())); }, []);
  const [gameType, setGameType] = useState<'truth' | 'dare' | null>(restored?.gameType ?? null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(restored?.currentQuestion ?? null);
  const [players, setPlayers] = useState<Player[]>(() => {
    if (restored) return restored.players;
    try {
      const saved = JSON.parse(localStorage.getItem('players') || '[]');
      return Array.isArray(saved) ? saved.map((p: Player) => ({ ...withInto(p), questionsAnswered: 0, jokersLeft: 1, passesLeft: 2 })) : [];
    } catch { return []; }
  });
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState<number>(restored?.currentPlayerIndex ?? 0);
  const [activeTab, setActiveTab] = useState<Tab>(() => (onAgendaPath() || openAdd ? 'agenda' : 'play'));
  const [place, setPlace, placeCtl] = usePlace();
  const [newDeals, markDealsSeen] = useNewDeals();
  const [levelToast, setLevelToast] = useState<GameLevel | null>(null);
  const [pending, setPending] = useState<{ level: GameLevel; up: boolean } | null>(null);
  const [pace, setPace] = useState<Pace>(restored?.pace ?? freshPace());
  const [heat, setHeat] = useState<boolean>(restored?.heat ?? false); // de groep stemde voor een hoger level
  const [groupAsk, setGroupAsk] = useState<GroupAsk>(restored?.groupAsk ?? 'no');
  const [tally, setTally] = useState<Tally>(restored?.tally ?? { cards: 0, truths: 0 });
  const [bonusActorIndex, setBonusActorIndex] = useState<number>(0);
  const [gameLevel, setGameLevel] = useState<GameLevel>(restored?.gameLevel ?? 'Sweet');
  const [gameTheme, setGameTheme] = useState<GameTheme>(restored?.gameTheme ?? 'friends');
  const [gameStartTime, setGameStartTime] = useState<number | null>(restored?.gameStartTime ?? null);
  const [isGameActive, setIsGameActive] = useState<boolean>(restored?.isGameActive ?? false);
  const [countdown, setCountdown] = useState<number>(restored?.currentQuestion?.timer || 30);
  const [starting, setStarting] = useState<boolean>(false);
  const [startError, setStartError] = useState<boolean>(false);
  const [showShareMenu, setShowShareMenu] = useState<boolean>(false);
  const [showRules, setShowRules] = useState<boolean>(false);
  const [showThemeSelection, setShowThemeSelection] = useState<boolean>(restored?.showThemeSelection ?? true);

  const [timerStarted, setTimerStarted] = useState<boolean>(false);

  // Spin the Bottle: de draaier, wie de fles aanwees, en bij een kaart de medespeler
  const [mode, setMode] = useState<GameMode>(restored?.isGameActive ? restored.mode ?? 'cards' : onBottlePath() ? 'bottle' : 'cards');
  const [phase, setPhase] = useState<BottlePhase>(restored?.phase === 'spinning' ? 'spin' : restored?.phase ?? 'spin');
  const [spinner, setSpinner] = useState<number>(restored?.spinner ?? 0);
  const [target, setTarget] = useState<number | null>(restored?.target ?? null);
  const [other, setOther] = useState<number | null>(restored?.other ?? null);
  const [twist, setTwist] = useState<Twist>(restored?.twist ?? 'none');
  const [switched, setSwitched] = useState<boolean>(false);
  const [ended, setEnded] = useState<Ended | null>(null);
  const bottle = mode === 'bottle';

  // Agenda en Spin the Bottle hebben een eigen adres, zodat je ze kunt delen en verversen
  useEffect(() => {
    const agenda = activeTab === 'agenda';
    if (activeTab === 'play') loadQuestions(); // kaarten alvast klaarzetten; op de agenda zijn ze niet nodig
    const path = agenda ? AGENDA_PATH : bottle ? BOTTLE_PATH : '/';
    if (location.pathname.replace(/\/+$/, '') !== path.replace(/\/+$/, '')) history.replaceState(null, '', path + location.search);
    document.title = agenda ? 'Adult Party Lifestyle Agenda | Lick or Lie' : bottle ? 'Spin the Bottle for adults | Lick or Lie' : 'Lick or Lie · Truth or dare for grown-ups';
  }, [activeTab, bottle]);

  // Lopend spel bewaren tegen per ongeluk verversen (zie utils/gameSession.ts)
  useEffect(() => {
    if (!isGameActive) return;
    saveGame({ players, currentPlayerIndex, gameLevel, gameTheme, gameStartTime, isGameActive, gameType, currentQuestion, showThemeSelection, seen: getSeenQuestions(), mode, phase, spinner, target, other, twist, pace, heat, tally, groupAsk });
  }, [groupAsk, pace, heat, tally, mode, phase, spinner, target, other, twist, players, currentPlayerIndex, gameLevel, gameTheme, gameStartTime, isGameActive, gameType, currentQuestion, showThemeSelection]);

  /* ---- Tempo: levels en bonusrondes, altijd tussen twee beurten (regels in utils/pace.ts) ---- */
  // Geeft het level terug waarmee de volgende kaart gekozen moet worden
  const advance = (now: Pace, actor: number, force = false): GameLevel => {
    const step = force ? 'level' : nextStep(now, gameLevel, players.length);
    const level = step === 'level' ? nextLevel(gameLevel) ?? gameLevel : gameLevel;
    const t = Date.now();
    setHeat(false);
    if (step === 'level') setPace({ ...now, levelCards: now.played, levelAt: t, ...(isAdFree() ? {} : { adCards: now.played, adAt: t }) });
    else setPace(step === 'bonus' ? { ...now, adCards: now.played, adAt: t } : now);
    if (!step) return level;
    // De groep is los en er wordt toch even gewisseld: hét moment om samen een vraag te bedenken
    if (step === 'level' && level === 'Sexy' && groupAsk === 'no') setGroupAsk('open');
    if (!isAdFree()) {
      setBonusActorIndex(actor);
      setPending({ level, up: step === 'level' });
    } else if (step === 'level') {
      setLevelToast(level);
      track('level_up', { level, theme: gameTheme, ad_free: true });
    }
    setGameLevel(level);
    return level;
  };

  const handleBonusRoundComplete = (penalty: 'none' | 'pass' | 'drink') => {
    if (!pending) return;
    if (penalty !== 'none') setPlayers(prev => prev.map((p, i) => (i !== bonusActorIndex ? p : { ...p, shots: (p.shots ?? 0) + 1, passesLeft: penalty === 'pass' ? Math.max(0, p.passesLeft - 1) : p.passesLeft })));
    if (pending.up) { track('level_up', { level: pending.level, theme: gameTheme, penalty }); setLevelToast(pending.level); }
    setPending(null);
  };

  useEffect(() => {
    // Pauzeert tijdens een level-up bonus-ronde/ad: anders loopt de countdown
    // onzichtbaar door en is de speler alweer bij een nieuwe vraag zodra de ad stopt.
    if (!isGameActive || !currentQuestion || !timerStarted || gameType !== 'dare' || pending || groupAsk === 'open') return;
    if (countdown <= 0) return;
    // Op de klok in plaats van tellen: gaat het scherm even uit, dan klopt de tijd nog steeds
    const endsAt = Date.now() + countdown * 1000;
    let lock: { release: () => Promise<void> } | undefined;
    let over = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } };
    nav.wakeLock?.request('screen').then(l => { if (over) l.release(); else lock = l; }).catch(() => { /* mag van het toestel niet */ });
    const stop = () => { over = true; clearInterval(timer); lock?.release().catch(() => { /* al weg */ }); lock = undefined; };
    const timer = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setCountdown(left);
      // De kaart blijft staan; de speler tikt zelf op Done
      if (left === 0) { stop(); try { navigator.vibrate?.([60, 60, 60]); } catch { /* niet ondersteund */ } }
    }, 250);
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGameActive, currentQuestion, timerStarted, gameType, pending, groupAsk]);

  // Meldingen gaan pas weg als de kaart voorbij is: tot dan kun je ze aanpassen
  const openCard = isGameActive ? currentQuestion?.id : undefined;
  useEffect(() => { flushReports(openCard); }, [openCard]);

  // Spelers onthouden op dit apparaat (alleen naam, geslacht en met wie ze dares willen)
  useEffect(() => {
    try { localStorage.setItem('players', JSON.stringify(players.map(({ name, gender, into }) => ({ name, gender, into })))); } catch { /* ignore */ }
  }, [players]);

  useEffect(() => {
    if (!levelToast) return;
    const t = setTimeout(() => setLevelToast(null), 2500);
    return () => clearTimeout(t);
  }, [levelToast]);

  // playerIndex meegeven: na setCurrentPlayerIndex is de state nog niet bijgewerkt,
  // waardoor de kaart anders voor de VORIGE speler werd gekozen.
  const generateQuestion = (playerIndex: number = currentPlayerIndex, level: GameLevel = gameLevel, now: Pace = pace) => {
    const currentPlayer = players[playerIndex];
    const card = selectCard(currentPlayer, players, gameTheme, level, Math.random() < 0.35 ? 'truth' : 'dare',
      { progress: level === gameLevel ? levelProgress(now, level, players.length) : 0, crowd: players.length });
    if (!card) {
      console.error('No questions available (yet) for', gameTheme, gameLevel);
      return;
    }
    const { type, question: newQuestion } = card;

    setGameType(type);
    setCurrentQuestion(newQuestion);
    setCountdown(newQuestion.timer || 30); // Use question's timer or default to 30 seconds
    setTimerStarted(false);
  };

  /* ---- Spin the Bottle ---- */
  const matches = (i: number) => players.map((_, k) => k).filter(k => k !== i && isValidInteraction(players[i], players[k]));

  const bottleLanded = (to: number) => {
    const run = (i: number) => players[i].truthRun ?? 0;
    const options: Twist[] = ['backfire'];
    if (run(to) < 2 && run(spinner) < 2) options.push('both');
    if (players.length > 2) options.push('passon');
    const fit = matches(to);
    if (fit.length > 1 && fit.every(i => hasPartnerDare(players[to], players[i], gameTheme, gameLevel))) options.push('group');
    const surprise = pickTwist(options);
    setTarget(to);
    setTwist(surprise);
    setGameType(surprise === 'both' ? 'truth' : surprise === 'group' ? 'dare' : pickType(run(surprise === 'backfire' ? spinner : to), tally));
    setPhase('choose');
  };

  // `chosen`: bij Group decides de speler die de groep koos
  const bottleShow = async (chosen?: number) => {
    if (target === null || starting) return;
    // Net ververst: eerst zeker weten dat de kaarten er zijn
    setStartError(false);
    if (!questions) {
      setStarting(true);
      const ready = await loadQuestions();
      setStarting(false);
      if (!ready) { setStartError(true); return; }
    }
    const wanted = gameType ?? 'dare';
    const performer = twist === 'backfire' ? spinner : target;
    const partner = chosen ?? (twist === 'backfire' ? target : spinner);
    const card = selectBottleCard(players[performer], players[partner], players, gameTheme, gameLevel, wanted, chosen !== undefined, levelProgress(pace, gameLevel, players.length));
    if (!card) return;
    const truth = card.type === 'truth';
    setTally(t => ({ cards: t.cards + 1, truths: t.truths + (truth ? 1 : 0) }));
    setPlayers(prev => prev.map((p, i) => (i === performer || (twist === 'both' && i === partner) ? { ...p, truthRun: truth ? (p.truthRun ?? 0) + 1 : 0 } : p)));
    setSwitched(card.type !== wanted);
    setCurrentPlayerIndex(performer);
    setOther(partner);
    setGameType(card.type);
    setCurrentQuestion(card.question);
    setCountdown(card.question.timer || 30);
    setTimerStarted(false);
    setPhase('card');
  };

  const addPlayer = (player: NewPlayer) => {
    if (player.name && !players.some(p => p.name === player.name)) {
      // Later binnen: begint gelijk met de rest, zodat de levels gewoon doorlopen
      setPlayers([...players, { 
        ...player, 
        questionsAnswered: isGameActive ? Math.min(...players.map(p => p.questionsAnswered)) : 0,
        jokersLeft: 1,
        passesLeft: 2
      }]);
    }
  };

  const updatePlayer = (index: number, updatedPlayer: NewPlayer) => {
    const newPlayers = [...players];
    newPlayers[index] = { ...players[index], ...updatedPlayer };
    setPlayers(newPlayers);
  };

  const removePlayer = (index: number) => {
    if (isGameActive && players.length <= 2) return;
    setPlayers(players.filter((_, i) => i !== index));
    // Plekken schuiven op: wie bezig is moet dezelfde persoon blijven
    const shift = (i: number) => (i > index ? i - 1 : i);
    setCurrentPlayerIndex(shift);
    setSpinner(shift);
    setTarget(t => (t === null ? null : shift(t)));
    setOther(o => (o === null ? null : shift(o)));
  };

  const startGame = () => {
    if (players.length >= 2) {
      setShowRules(true);
    }
  };

  const playerActions = { onAdd: addPlayer, onUpdate: updatePlayer, onRemove: removePlayer };

  const handleStartGameAfterRules = async () => {
    // Trage of weggevallen verbinding: eerst zeker weten dat de kaarten er zijn
    setStarting(true); setStartError(false);
    const ready = await loadQuestions();
    setStarting(false);
    if (!ready) { setStartError(true); return; }
    setShowRules(false);
    setEnded(null);
    setIsGameActive(true);
    setGameStartTime(Date.now());
    setPace(freshPace());
    setGroupAsk('no');
    setTally({ cards: 0, truths: 0 });
    setHeat(false);
    track('game_start', { theme: gameTheme, players: players.length, mode });
    if (bottle) { setSpinner(Math.floor(Math.random() * players.length)); setTarget(null); setTwist('none'); setPhase('spin'); }
    else generateQuestion();
  };

  const stopGame = (final: Player[] = players) => {
    if (final.some(p => p.questionsAnswered > 0)) setEnded({ players: final, level: gameLevel, minutes: gameStartTime ? Math.round((Date.now() - gameStartTime) / 60000) : 0 });
    resetSeenQuestions();
    clearGame();
    if (gameStartTime) {
      track('game_end', {
        theme: gameTheme,
        mode,
        level: gameLevel,
        players: players.length,
        minutes: Math.round((Date.now() - gameStartTime) / 60000),
        cards: final.reduce((n, p) => n + p.questionsAnswered, 0),
      });
    }
    setGameType(null);
    setCurrentQuestion(null);
    setIsGameActive(false);
    setGameStartTime(null);
    setGameLevel('Sweet');
    setPending(null);
    setHeat(false);
    setPace(freshPace());
    setTally({ cards: 0, truths: 0 });
    setCurrentPlayerIndex(0);
    setPhase('spin');
    setTarget(null);
    setOther(null);
    setTwist('none');
    setTimerStarted(false);
    setPlayers(prevPlayers => 
      prevPlayers.map(player => ({ 
        ...player, 
        questionsAnswered: 0,
        jokersLeft: 1,
        passesLeft: 2,
        dares: 0,
        truths: 0,
        shots: 0,
        truthRun: 0
      }))
    );
  };

  const patchCurrent = (patch: (p: Player) => Partial<Player>) =>
    setPlayers(prev => prev.map((p, i) => (i === currentPlayerIndex ? { ...p, ...patch(p) } : p)));

  const moveToNextPlayer = (done = true) => {
    const did = (p: Player) => (gameType === 'dare' ? { dares: (p.dares ?? 0) + 1 } : { truths: (p.truths ?? 0) + 1 });
    const both = bottle && twist === 'both';
    const scored = (p: Player, i: number) => (i === currentPlayerIndex || (both && i === other) ? { ...p, ...did(p) } : p);
    // Laatste level voorbij: deze kaart telt nog mee, daarna het eindscherm
    if (isOver({ ...pace, played: pace.played + 1 }, gameLevel)) {
      stopGame((done ? players.map(scored) : players).map((p, i) => (i === currentPlayerIndex ? { ...p, questionsAnswered: p.questionsAnswered + 1 } : p)));
      return;
    }
    if (done) {
      setPlayers(prev => prev.map(scored));
    }
    if (bottle) {
      // Wie net aan de beurt was, draait de volgende keer
      patchCurrent(p => ({ questionsAnswered: p.questionsAnswered + 1 }));
      setSpinner(currentPlayerIndex);
      setCurrentQuestion(null);
      setGameType(null);
      setTimerStarted(false);
      setTarget(null);
      setOther(null);
      setTwist('none');
      setPhase('spin');
      advance({ ...pace, played: pace.played + 1 }, currentPlayerIndex);
      return;
    }
    // Net ververst en de kaarten zijn er nog niet: eerst laden, dan pas verder
    if (!questions) { loadQuestions().then(ok => { if (ok) moveToNextPlayer(false); }); return; }
    patchCurrent(p => ({ questionsAnswered: p.questionsAnswered + 1 }));
    
    const nextIndex = (currentPlayerIndex + 1) % players.length;
    setCurrentPlayerIndex(nextIndex);
    const now = { ...pace, played: pace.played + 1 };
    generateQuestion(nextIndex, advance(now, currentPlayerIndex, heat), now);

    setTimerStarted(false);
  };

  const handleUseJoker = () => {
    patchCurrent(p => ({ jokersLeft: Math.max(0, p.jokersLeft - 1) }));
    track('joker_used', { level: gameLevel });
    moveToNextPlayer(false);
  };

  const handleUsePass = () => {
    patchCurrent(p => ({ passesLeft: Math.max(0, p.passesLeft - 1), shots: (p.shots ?? 0) + 1 }));
    track('pass_used', { level: gameLevel });
    moveToNextPlayer(false);
  };

  // Passes en joker op en toch echt niet: nee is nee, maar je beurt gaat door met een truth
  const handleRefuse = async () => {
    track('card_refused', { level: gameLevel, type: gameType ?? '' });
    patchCurrent(p => ({ shots: (p.shots ?? 0) + 1 }));
    if (gameType === 'dare' && await loadQuestions()) {
      const truth = selectQuestion(players[currentPlayerIndex], players, gameTheme, gameLevel, 'truth', { progress: levelProgress(pace, gameLevel, players.length), crowd: players.length });
      if (truth) {
        setSwitched(false);
        setTimerStarted(false);
        setGameType('truth');
        setCurrentQuestion(truth);
        return;
      }
    }
    moveToNextPlayer(false);
  };

  // De agenda is openbare informatie (ook voor Google); het spel en de rest vragen eerst je leeftijd
  if (!ageConfirmed && activeTab !== 'agenda') {
    return (
      <AgeGate
        onConfirm={() => {
          try { localStorage.setItem('age_confirmed', '1'); } catch { /* ignore */ }
          track('age_confirmed');
          setAgeConfirmed(true);
        }}
        onDecline={() => {
          track('age_declined');
          window.location.href = 'https://www.google.com';
        }}
      />
    );
  }

  if (pending) {
    const actor = players[bonusActorIndex] ?? players[currentPlayerIndex];
    return <BonusRoundAd level={pending.level} up={pending.up} actor={actor} players={players} onComplete={handleBonusRoundComplete} />;
  }

  if (isGameActive && groupAsk === 'open' && activeTab === 'play') {
    return <GroupQuestion theme={gameTheme} players={players.length} onDone={ms => {
      // De speltijd stond stil zolang de groep bezig was
      setPace(p => ({ ...p, levelAt: p.levelAt + ms, adAt: p.adAt + ms }));
      setGroupAsk('done');
      setLevelToast(gameLevel);
    }} />;
  }

  const inGame = isGameActive && (bottle || (!!gameType && !!currentQuestion));

  const share = async () => {
    const shareData = { title: 'Lick or Lie', text: bottle ? 'Spin the bottle, for grown-ups 😈' : 'Truth or dare, for grown-ups 😈', url: `https://www.lickorlie.com${bottle ? BOTTLE_PATH : '/'}` };
    try {
      if (navigator.share) { await navigator.share(shareData); track('share', { platform: 'native' }); }
      else setShowShareMenu(true);
    } catch { /* geannuleerd */ }
  };

  const renderPlay = () => {
    if (isGameActive && bottle && phase !== 'card') {
      return (
        <BottleScreen
          players={players}
          spinner={spinner}
          target={target}
          phase={phase}
          twist={twist}
          level={gameLevel}
          loadError={startError}
          loading={starting}
          onSpin={() => setPhase('spinning')}
          onLanded={bottleLanded}
          onPassOn={to => {
            // Kiest iemand de draaier zelf, dan speelt die met degene die aanwees
            if (to === spinner && target !== null) setSpinner(target);
            setTarget(to);
            setTwist('none');
            setGameType(pickType(players[to].truthRun ?? 0, tally));
          }}
          onShow={bottleShow}
          type={gameType}
          groupOptions={target === null ? [] : matches(target)}
          heat={{ can: canHeat(pace, gameLevel), waiting: false, onUp: () => { track('heat_vote', { level: gameLevel }); advance(pace, spinner, true); } }}
          playerActions={playerActions}
          onStop={() => stopGame()}
        />
      );
    }
    if (inGame && currentQuestion && gameType) {
      return (
        <GameScreen
          type={gameType}
          question={currentQuestion}
          players={players}
          currentPlayerIndex={currentPlayerIndex}
          level={gameLevel}
          countdown={countdown}
          timerStarted={timerStarted}
          onStartTimer={() => setTimerStarted(true)}
          onNext={() => moveToNextPlayer()}
          onJoker={handleUseJoker}
          onPass={handleUsePass}
          onRefuse={handleRefuse}
          playerActions={playerActions}
          onStop={() => stopGame()}
          bottlePartner={bottle && other !== null ? players[other] : undefined}
          bothAnswer={bottle && twist === 'both'}
          heat={bottle ? undefined : { can: canHeat(pace, gameLevel), waiting: heat, onUp: () => { track('heat_vote', { level: gameLevel }); setHeat(true); } }}
          note={bottle && switched ? (gameType === 'truth' ? 'No new dares left for you in this level, so here is a truth.' : 'No new truths left in this level, so here is a dare.') : undefined}
        />
      );
    }
    if (ended) {
      return <EndScreen ended={ended} theme={gameTheme} starting={starting} error={startError} onAgain={handleStartGameAfterRules} onShare={share} onChange={() => { setEnded(null); setShowThemeSelection(true); }} />;
    }
    if (showThemeSelection) {
      return (
        <EditionPicker
          onShare={share}
          mode={mode}
          onMode={m => { setMode(m); track('mode_selected', { mode: m }); }}
          onPick={(theme: GameTheme) => {
            setGameTheme(theme);
            track('theme_selected', { theme });
            setShowThemeSelection(false);
          }}
        />
      );
    }
    return (
      <PlayerSetup
        players={players}
        actions={playerActions}
        onRemoveAll={() => setPlayers([])}
        onBack={() => setShowThemeSelection(true)}
        onStart={startGame}
      />
    );
  };

  return (
    <div className="isolate h-screen-safe flex flex-col bg-cream text-ink overflow-hidden">
      {isXmasActive() && <SnowOverlay festive={!inGame} />}
      {isXmasActive() && <XmasDecor piles={activeTab === 'play' && showThemeSelection && !inGame} />}
      <main className="flex-1 min-h-0">
        {activeTab === 'play' && renderPlay()}
        <Suspense fallback={<p className="py-16 text-center text-muted">Loading…</p>}>
        {activeTab === 'agenda' && <Agenda place={place} onPlace={setPlace} ctl={placeCtl} />}
        {activeTab === 'deals' && <Deals place={place} onPlace={setPlace} ctl={placeCtl} />}
        {activeTab === 'more' && <More adFree={adFree} onAdFreeChange={setAdFreeFlag} onPlay={() => setActiveTab('play')} />}
        </Suspense>
      </main>

      <CookieBanner />

      {/* Menubalk: overal, behalve tijdens een lopend spel */}
      {!(activeTab === 'play' && inGame) && <TabBar active={activeTab} dot={{ deals: newDeals }} onChange={t => { setActiveTab(t); if (t === 'deals') markDealsSeen(); track('tab_open', { tab: t }); }} />}

      {/* Spelregels vlak voor de start */}
      <Sheet open={showRules} onClose={() => setShowRules(false)} title="Before you start 😈">
        <ul className="space-y-2.5 text-[15px] mb-3">
          <li>{bottle ? 'Spin. The bottle picks who, the game picks truth or dare. Then they spin 🍾' : 'Take turns. Every card is a truth or a dare 🃏'}</li>
          <li>Don't want to? A joker is free, a pass costs a shot 🥃</li>
          <li>It gets hotter as you play. Agree on a safeword: anyone can stop at any time.</li>
        </ul>
        <details className="mb-5 text-[15px]">
          <summary className="cursor-pointer min-h-[44px] flex items-center text-muted underline underline-offset-4">All rules</summary>
          <ul className="space-y-2 text-muted">
            <li><b className="text-ink">Per player</b> 1 joker and 2 passes. A shot can also be something else mind-expanding.</li>
            <li><b className="text-ink">Timer</b> Some dares have one. You are done when it is.</li>
            {bottle && <li><b className="text-ink">Together</b> A partner dare is with the person who spun, if that fits both of you.</li>}
            <li><b className="text-ink">Faster?</b> After 5 cards you can vote to turn up the heat 🔥</li>
            {bottle && <li><b className="text-ink">Twists</b> Sometimes the bottle changes the rules. You will see.</li>}
            <li><b className="text-ink">Levels</b> {LEVEL_LINE}</li>
          </ul>
        </details>
        {startError && <p className="text-[13px] text-rouge-text mb-2">Couldn't load the cards. Check your connection and try again.</p>}
        <Btn variant="primary" full disabled={starting} onClick={handleStartGameAfterRules}>{starting ? 'Shuffling the cards…' : "Let's play"}</Btn>
      </Sheet>

      {/* Level up-melding */}
      {levelToast && (
        <div className="fixed top-4 inset-x-0 z-50 flex justify-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: dur.toast, ease: ease.silk }}
            className="toast flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold shadow-card"
          >
            <span className="w-2 h-2 rounded-full" style={{ background: LEVEL_VAR[LEVELS.indexOf(levelToast)] }} />
            {levelLabel(levelToast)}
          </motion.div>
        </div>
      )}

      <ShareMenu
        isOpen={showShareMenu}
        onClose={() => setShowShareMenu(false)}
        onShare={async (platform) => {
          const shareText = bottle ? 'Spin the bottle, for grown-ups 😈' : 'Truth or dare, for grown-ups 😈';
          const shareUrl = `https://www.lickorlie.com${bottle ? BOTTLE_PATH : '/'}`;
          track('share', { platform });
          if (platform === 'whatsapp') window.open(`https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, '_blank');
          else if (platform === 'sms') window.open(`sms:?body=${encodeURIComponent(`${shareText} ${shareUrl}`)}`, '_blank');
          else {
            // Dit menu verschijnt alleen als de browser zelf niet kan delen: link kopiëren
            try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); return true; } catch { return false; }
          }
          setShowShareMenu(false);
          return false;
        }}
      />
    </div>
  );
};

export default App;
