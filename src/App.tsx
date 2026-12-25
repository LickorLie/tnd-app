import React, { lazy, Suspense, useState, useEffect } from 'react';
import BonusRoundAd from './components/BonusRoundAd';
import ShareMenu from './components/ShareMenu';
import AgeGate from './components/AgeGate';
import TabBar, { Tab } from './components/TabBar';
import { motion } from 'framer-motion';
import { Btn, Sheet, LEVEL_EMOJI, LEVELS, LEVEL_VAR } from './components/ui';
import { dur, ease } from './utils/motion';
import { EditionPicker, PlayerSetup } from './screens/PlayScreens';
import GameScreen from './screens/GameScreen';
import BottleScreen from './screens/BottleScreen';
import { BottlePhase, GameMode, Twist, pickTwist } from './utils/bottle';
import { GameLevel, GameTheme, Player, Question } from './types';
import { selectCard, selectBottleCard, resetSeenQuestions, getSeenQuestions, setSeenQuestions } from './utils/questionSelector';
import { loadGame, saveGame, clearGame } from './utils/gameSession';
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
import { questions, loadQuestions } from './data/questions';
import { AGENDA_PATH, onAgendaPath } from './utils/events';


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
      return Array.isArray(saved) ? saved.map((p: Player) => ({ ...p, questionsAnswered: 0, jokersLeft: 1, passesLeft: 2 })) : [];
    } catch { return []; }
  });
  const [currentPlayerIndex, setCurrentPlayerIndex] = useState<number>(restored?.currentPlayerIndex ?? 0);
  const [activeTab, setActiveTab] = useState<Tab>(() => (onAgendaPath() ? 'agenda' : 'play'));
  // De agenda heeft een eigen adres, zodat je hem kunt delen en verversen
  useEffect(() => {
    const agenda = activeTab === 'agenda';
    if (activeTab === 'play') loadQuestions(); // kaarten alvast klaarzetten; op de agenda zijn ze niet nodig
    if (agenda !== onAgendaPath()) history.replaceState(null, '', agenda ? AGENDA_PATH : '/');
    document.title = agenda ? 'Adult Party Lifestyle Agenda | Lick or Lie' : 'Lick or Lie · Truth or dare for grown-ups';
  }, [activeTab]);
  const [place, setPlace, placeCtl] = usePlace();
  const [newDeals, markDealsSeen] = useNewDeals();
  const [levelToast, setLevelToast] = useState<GameLevel | null>(null);
  const [pendingLevel, setPendingLevel] = useState<GameLevel | null>(null);
  const [bonusActorIndex, setBonusActorIndex] = useState<number>(0);
  const [showHeadsUp, setShowHeadsUp] = useState<boolean>(() => { try { return localStorage.getItem('headsup_seen') !== '1'; } catch { return true; } });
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
  const [mode, setMode] = useState<GameMode>(restored?.mode ?? 'cards');
  const [phase, setPhase] = useState<BottlePhase>(restored?.phase === 'spinning' ? 'spin' : restored?.phase ?? 'spin');
  const [spinner, setSpinner] = useState<number>(restored?.spinner ?? 0);
  const [target, setTarget] = useState<number | null>(restored?.target ?? null);
  const [other, setOther] = useState<number | null>(restored?.other ?? null);
  const [twist, setTwist] = useState<Twist>(restored?.twist ?? 'none');
  const [switched, setSwitched] = useState<boolean>(false);
  const bottle = mode === 'bottle';

  // Lopend spel bewaren tegen per ongeluk verversen (zie utils/gameSession.ts)
  useEffect(() => {
    if (!isGameActive) return;
    saveGame({ players, currentPlayerIndex, gameLevel, gameTheme, gameStartTime, isGameActive, gameType, currentQuestion, showThemeSelection, seen: getSeenQuestions(), mode, phase, spinner, target, other, twist });
  }, [mode, phase, spinner, target, other, twist, players, currentPlayerIndex, gameLevel, gameTheme, gameStartTime, isGameActive, gameType, currentQuestion, showThemeSelection]);
  useEffect(() => {
    // Terwijl een bonus-ronde loopt (of er al eentje op de plank ligt), niet opnieuw checken.
    // Bij de fles alleen tussen twee beurten, zodat een draai of kaart nooit wordt afgebroken.
    if (isGameActive && gameStartTime && !pendingLevel && (!bottle || phase === 'spin')) {
      const checkGameLevel = () => {
        const timeElapsed = Date.now() - gameStartTime;
        const answered = (n: number) => bottle
          ? players.reduce((sum, p) => sum + p.questionsAnswered, 0) >= n * players.length
          : players.every(p => p.questionsAnswered >= n);
        let next: GameLevel | null = null;
        if ((timeElapsed >= 15 * 60 * 1000 || answered(2)) && gameLevel === 'Sweet') next = 'Hot';
        else if ((timeElapsed >= 30 * 60 * 1000 || answered(4)) && gameLevel === 'Hot') next = 'Sexy';
        else if ((timeElapsed >= 45 * 60 * 1000 || answered(6)) && gameLevel === 'Sexy') next = 'Spicy';
        else if ((timeElapsed >= 60 * 60 * 1000 || answered(8)) && gameLevel === 'Spicy') next = 'Wet & Wild';
        if (next) {
          // Advertenties alleen voor wie niet voor ad-free betaalde; level-up gaat dan direct door.
          if (isAdFree()) {
            setGameLevel(next);
            setLevelToast(next);
            track('level_up', { level: next, theme: gameTheme, ad_free: true });
          } else {
            setBonusActorIndex(currentPlayerIndex);
            setPendingLevel(next);
          }
        }
      };

      // De fles is soms korter dan een seconde stil: dan meteen kijken of het level omhoog mag
      if (bottle) checkGameLevel();
      const interval = setInterval(checkGameLevel, 1000);
      return () => clearInterval(interval);
    }
  }, [isGameActive, gameStartTime, players, gameLevel, players.length, pendingLevel, currentPlayerIndex, gameTheme, bottle, phase]);

  const handleBonusRoundComplete = (penalty: 'none' | 'pass' | 'drink') => {
    if (!pendingLevel) return;
    if (penalty === 'pass') {
      setPlayers(prev => {
        const next = [...prev];
        if (next[bonusActorIndex]) next[bonusActorIndex] = { ...next[bonusActorIndex], passesLeft: Math.max(0, next[bonusActorIndex].passesLeft - 1) };
        return next;
      });
    }
    track('level_up', { level: pendingLevel, theme: gameTheme, penalty });
    setGameLevel(pendingLevel);
    setLevelToast(pendingLevel);
    setPendingLevel(null);
  };

  useEffect(() => {
    // Pauzeert tijdens een level-up bonus-ronde/ad: anders loopt de countdown
    // onzichtbaar door en is de speler alweer bij een nieuwe vraag zodra de ad stopt.
    if (!isGameActive || !currentQuestion || !timerStarted || gameType !== 'dare' || pendingLevel) return;
    const timer = setTimeout(() => {
      if (countdown <= 1) moveToNextPlayer();
      else setCountdown(countdown - 1);
    }, 1000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGameActive, currentQuestion, timerStarted, gameType, countdown, pendingLevel]);

  // Spelers onthouden op dit apparaat (alleen naam, geslacht, geaardheid)
  useEffect(() => {
    try { localStorage.setItem('players', JSON.stringify(players.map(({ name, gender, orientation }) => ({ name, gender, orientation })))); } catch { /* ignore */ }
  }, [players]);

  useEffect(() => {
    if (!levelToast) return;
    const t = setTimeout(() => setLevelToast(null), 2500);
    return () => clearTimeout(t);
  }, [levelToast]);

  // playerIndex meegeven: na setCurrentPlayerIndex is de state nog niet bijgewerkt,
  // waardoor de kaart anders voor de VORIGE speler werd gekozen.
  const generateQuestion = (playerIndex: number = currentPlayerIndex) => {
    const currentPlayer = players[playerIndex];
    const card = selectCard(currentPlayer, players, gameTheme, gameLevel, Math.random() < 0.35 ? 'truth' : 'dare');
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
  const bottleLanded = (to: number) => {
    setTarget(to);
    setTwist(pickTwist(players.length));
    setPhase('choose');
  };

  const bottleChoose = async (wanted: 'truth' | 'dare') => {
    if (target === null || starting) return;
    // Net ververst: eerst zeker weten dat de kaarten er zijn
    setStartError(false);
    if (!questions) {
      setStarting(true);
      const ready = await loadQuestions();
      setStarting(false);
      if (!ready) { setStartError(true); return; }
    }
    const performer = twist === 'backfire' ? spinner : target;
    const partner = twist === 'backfire' ? target : spinner;
    const card = selectBottleCard(players[performer], players[partner], players, gameTheme, gameLevel, wanted);
    if (!card) return;
    setSwitched(card.type !== wanted);
    setCurrentPlayerIndex(performer);
    setOther(partner);
    setGameType(card.type);
    setCurrentQuestion(card.question);
    setCountdown(card.question.timer || 30);
    setTimerStarted(false);
    setPhase('card');
  };

  const addPlayer = (player: Omit<Player, 'questionsAnswered' | 'jokersLeft' | 'passesLeft'>) => {
    if (player.name && !players.some(p => p.name === player.name)) {
      setPlayers([...players, { 
        ...player, 
        questionsAnswered: 0,
        jokersLeft: 1,
        passesLeft: 2
      }]);
    }
  };

  const updatePlayer = (index: number, updatedPlayer: Omit<Player, 'questionsAnswered' | 'jokersLeft' | 'passesLeft'>) => {
    const newPlayers = [...players];
    newPlayers[index] = { 
      ...updatedPlayer, 
      questionsAnswered: players[index].questionsAnswered,
      jokersLeft: players[index].jokersLeft,
      passesLeft: players[index].passesLeft
    };
    setPlayers(newPlayers);
  };

  const removePlayer = (index: number) => {
    setPlayers(players.filter((_, i) => i !== index));
  };

  const startGame = () => {
    if (players.length >= 2) {
      setShowRules(true);
    }
  };

  const handleStartGameAfterRules = async () => {
    // Trage of weggevallen verbinding: eerst zeker weten dat de kaarten er zijn
    setStarting(true); setStartError(false);
    const ready = await loadQuestions();
    setStarting(false);
    if (!ready) { setStartError(true); return; }
    setShowRules(false);
    setIsGameActive(true);
    setGameStartTime(Date.now());
    track('game_start', { theme: gameTheme, players: players.length, mode });
    if (bottle) { setSpinner(Math.floor(Math.random() * players.length)); setTarget(null); setTwist('none'); setPhase('spin'); }
    else generateQuestion();
  };

  const stopGame = () => {
    resetSeenQuestions();
    clearGame();
    if (gameStartTime) {
      track('game_end', {
        theme: gameTheme,
        mode,
        level: gameLevel,
        players: players.length,
        minutes: Math.round((Date.now() - gameStartTime) / 60000),
        cards: players.reduce((n, p) => n + p.questionsAnswered, 0),
      });
    }
    setGameType(null);
    setCurrentQuestion(null);
    setIsGameActive(false);
    setGameStartTime(null);
    setGameLevel('Sweet');
    setPendingLevel(null);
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
        passesLeft: 2
      }))
    );
  };

  const patchCurrent = (patch: (p: Player) => Partial<Player>) =>
    setPlayers(prev => prev.map((p, i) => (i === currentPlayerIndex ? { ...p, ...patch(p) } : p)));

  const moveToNextPlayer = () => {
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
      return;
    }
    // Net ververst en de kaarten zijn er nog niet: eerst laden, dan pas verder
    if (!questions) { loadQuestions().then(ok => { if (ok) moveToNextPlayer(); }); return; }
    patchCurrent(p => ({ questionsAnswered: p.questionsAnswered + 1 }));
    
    const nextIndex = (currentPlayerIndex + 1) % players.length;
    setCurrentPlayerIndex(nextIndex);
    generateQuestion(nextIndex);

    setTimerStarted(false);
  };

  const handleUseJoker = () => {
    patchCurrent(p => ({ jokersLeft: Math.max(0, p.jokersLeft - 1) }));
    track('joker_used', { level: gameLevel });
    moveToNextPlayer();
  };

  const handleUsePass = () => {
    patchCurrent(p => ({ passesLeft: Math.max(0, p.passesLeft - 1) }));
    track('pass_used', { level: gameLevel });
    moveToNextPlayer();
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

  if (pendingLevel) {
    const actor = players[bonusActorIndex] ?? players[currentPlayerIndex];
    return <BonusRoundAd level={pendingLevel} actor={actor} players={players} onComplete={handleBonusRoundComplete} />;
  }

  const inGame = isGameActive && (bottle || (!!gameType && !!currentQuestion));

  const share = async () => {
    const shareData = { title: 'Lick or Lie', text: 'Truth or dare, for grown-ups 😈', url: 'https://lickorlie.com' };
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
          }}
          onChoose={bottleChoose}
          onStop={stopGame}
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
          onNext={moveToNextPlayer}
          onJoker={handleUseJoker}
          onPass={handleUsePass}
          onStop={stopGame}
          bottlePartner={bottle && other !== null ? players[other] : undefined}
          bothAnswer={bottle && twist === 'both'}
          note={bottle && switched ? (gameType === 'truth' ? 'No new dares left for you in this level, so here is a truth.' : 'No new truths left in this level, so here is a dare.') : undefined}
        />
      );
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
        onAdd={addPlayer}
        onUpdate={updatePlayer}
        onRemove={removePlayer}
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
        {activeTab === 'more' && <More adFree={adFree} onAdFreeChange={setAdFreeFlag} />}
        </Suspense>
      </main>

      <CookieBanner />

      {/* Menubalk: overal, behalve tijdens een lopend spel */}
      {!(activeTab === 'play' && inGame) && <TabBar active={activeTab} dot={{ deals: newDeals }} onChange={t => { setActiveTab(t); if (t === 'deals') markDealsSeen(); track('tab_open', { tab: t }); }} />}

      {/* Spelregels vlak voor de start */}
      <Sheet open={showRules} onClose={() => setShowRules(false)} title="Before you start 😈">
        <ul className="space-y-2.5 text-[15px] mb-5">
          {bottle && <li><b>The bottle 🍾</b> <span className="text-muted">Spin it. Whoever it points at picks truth or dare, and any partner card is with the person who spun. Then they spin.</span></li>}
          {bottle && <li><b>Twists</b> <span className="text-muted">Sometimes the bottle changes the rules. You will see.</span></li>}
          <li><b>Truth 🤭</b> <span className="text-muted">Answer honestly.</span></li>
          <li><b>Dare 😈</b> <span className="text-muted">Go all in, or use a pass or joker.</span></li>
          <li><b>1 joker</b> <span className="text-muted">per player, free to use, no consequence.</span></li>
          <li><b>2 passes</b> <span className="text-muted">per player — but a pass always costs a shot 🥃 or something else mind-expanding.</span></li>
          <li><b>Levels</b> <span className="text-muted">Sweet 🍒 → Hot 🌶️ → Sexy 🍑 → Spicy 🥵 → Wet &amp; Wild 💦</span></li>
          <li><b>Consent</b> <span className="text-muted">Agree on a safeword. Anyone can stop at any time.</span></li>
        </ul>
        {startError && <p className="text-[13px] text-rouge-text mb-2">Couldn't load the cards. Check your connection and try again.</p>}
        <Btn variant="primary" full disabled={starting} onClick={handleStartGameAfterRules}>{starting ? 'Shuffling the cards…' : "Let's play"}</Btn>
      </Sheet>

      {/* Eenmalige uitleg over geslacht/geaardheid */}
      <Sheet open={showHeadsUp && activeTab === 'play' && !showThemeSelection && !inGame} onClose={() => { setShowHeadsUp(false); try { localStorage.setItem('headsup_seen', '1'); } catch { /* ignore */ } }} title="Quick heads-up 🫣">
        <p className="text-muted mb-4">To match dares correctly, the game uses man or woman, and straight or bi. Full inclusivity isn't possible yet, but we're working on it.</p>
        <Btn full onClick={() => { setShowHeadsUp(false); try { localStorage.setItem('headsup_seen', '1'); } catch { /* ignore */ } }}>Got it</Btn>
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
            Level up: {levelToast} {LEVEL_EMOJI[levelToast]}
          </motion.div>
        </div>
      )}

      <ShareMenu
        isOpen={showShareMenu}
        onClose={() => setShowShareMenu(false)}
        onShare={async (platform) => {
          const shareText = 'Truth or dare, for grown-ups 😈';
          const shareUrl = 'https://lickorlie.com';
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
