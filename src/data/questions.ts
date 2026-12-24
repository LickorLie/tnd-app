import { GameTheme, GameLevel, Question, GenderTarget } from '../types';
import { supabase } from '../utils/supabase'

type QuestionType = 'truth' | 'dare';

type Questions = {
  [K in GameTheme]: {
    [L in GameLevel]: {
      [T in QuestionType]: Question[];
    };
  };
};
let initialQuestions: Questions


// 'man'/'male' -> male, 'vrouw'/'female' -> female, alles anders -> any
const normalizeGender = (value: unknown): GenderTarget => {
  const v = String(value ?? '').trim().toLowerCase();
  if (v === 'man' || v === 'male') return 'male';
  if (v === 'vrouw' || v === 'female') return 'female';
  return 'any';
};

// Supabase geeft maximaal 1000 rijen per keer terug, dus in blokken ophalen.
const PAGE = 1000;
async function fetchAllRows() {
  const page = (n: number) => supabase.from('questions').select('*', { count: 'exact' }).order('id').range(n * PAGE, (n + 1) * PAGE - 1);
  const first = await page(0);
  if (first.error || !first.data) return { data: null, error: first.error };
  const pages = Math.ceil((first.count ?? first.data.length) / PAGE);
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_, i) => page(i + 1)));
  // Mislukt een later blok, dan spelen we met de kaarten die er wel zijn.
  rest.forEach(r => { if (r.error) console.error('Error fetching questions page:', r.error); });
  return { data: [...first.data, ...rest.flatMap(r => r.data ?? [])], error: null };
}

async function fetchQuestions() {
const { data,error } = await fetchAllRows()
if(data) {
  // console.log("Response from Supabase:", data);
  let questions = {
    friends: {
      Sweet: {
        truth: [],
        dare: []
      },
      Hot: {
        truth: [],
        dare: []
      },
      Spicy: {
        truth: [],
        dare: []
      },
      Sexy: {
     truth: [],
        dare: []
      },
 WetnWild: {
        truth: [],
        dare: []
      }
    },
    lovers: {
      Sweet: {
        truth: [],
        dare: []
      },
      Hot: {
        truth: [],
        dare: []
      },
      Spicy: {
        truth: [],
        dare: []
      },
     Sexy: {
        truth: [],
        dare: []
      },
    WetnWild: {
        truth: [],
        dare: []
      }
     
    },
    "🍍": {
      Sweet: {
        truth: [],
        dare: []
      },
      Hot: {
        truth: [],
        dare: []
      },
      Spicy: {
        truth: [],
        dare: []
      },
     Sexy: {
        truth: [],
        dare: []
      },
 WetnWild: {
        truth: [],
        dare: []
      }
    }
  };
  
  // Map the data to the questions object
  // Normalize values from the database so one badly entered row
  // (empty level, lowercase "spicy", extra spaces) can't break loading all questions.
  const levelKeys: Record<string, string> = {
    sweet: 'Sweet', hot: 'Hot', spicy: 'Spicy', sexy: 'Sexy',
    wetnwild: 'WetnWild', 'wet & wild': 'WetnWild', 'wet&wild': 'WetnWild', 'wet and wild': 'WetnWild',
  };
  data.forEach((item) => {
    const theme = String(item.theme ?? '').trim() as GameTheme;
    const level = levelKeys[String(item.level ?? '').trim().toLowerCase()] as GameLevel;
    const type = String(item.type ?? '').trim().toLowerCase() as QuestionType;
    const themeBucket = (questions as Record<string, Record<string, Record<string, Question[]>>>)[theme];
    if (!themeBucket || !level || !themeBucket[level] || !themeBucket[level][type]) {
      console.warn('Skipping question with invalid theme/level/type:', item.id, item.theme, item.level, item.type);
      return;
    }
    // Een dare met [partner] in de tekst heeft altijd een partner nodig, ook als het vinkje ontbreekt.
    const requiresPartner = item.requirespartner === true || (type === 'dare' && /\[partner\]/i.test(item.question ?? ''));
    const question: Question = {
      text: item.question,
      requiresPartner,
      type: requiresPartner ? 'partner' : 'solo',
      timer: item.timer || 30,
      forPlayer: normalizeGender(item.voor_speler),
      forPartner: normalizeGender(item.voor_partner),
      seasonalTag: item.seasonal_tag || undefined,
    };
    // console.log('Mapping Question : ', question)
    // console.log('Mapping ID : ', item.id)
    
    questions= {
      ...questions,
      [theme]: {
        ...questions[theme],
        [level]: {
          ...questions[theme][level],
          [type]: [...questions[theme][level][type], question]
        }
      }
    };
    
    // console.log(`Added question: ${item.question} to ${theme} - ${level} - ${type}`);
  });
  // console.log("Mapped questions:", questions);
  initialQuestions=questions;

}

else {
  console.error("Error fetching questions from Supabase:", error);
  
}
}
fetchQuestions().then(() => {
  
const finalQuestions: Questions = initialQuestions; // Final questions object to be exported
  // console.log("Final questions loaded:", initialQuestions );
  // console.log("Total questions loaded:",finalQuestions);
  questions = initialQuestions; // Assign to the questions export
}).catch((error) => {
  console.error("Error loading questions:", error);
});

export let questions: Questions ;

// Fetch questions from Supabase
// const fetchQuestions = async () => {
//   const { data, error } = await supabase
//     .from('questions')
//     .select('*');

//   if (error) {
//     console.error("Error fetching questions:", error);
//     return [];
//   }

//   return data;
// }
// // Fetch questions and log them
// fetchQuestions().then((questions) => {
//   console.log("Fetched questions:", questions);
// }).catch((error) => {
//   console.error("Error:", error);
// });


// export const questions: Questions = {
//   friends: {
//     Mild: {
//       truth: [
//         { text: "What's the most embarrassing thing you've done in public?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest pet peeve?", requiresPartner: false, type: 'solo' },
//         { text: "What's your guilty pleasure?", requiresPartner: false, type: 'solo' },
//         { text: "What's the silliest thing you're afraid of?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most embarrassing childhood memory?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a compliment while maintaining eye contact", requiresPartner: true, type: 'partner' },
//         { text: "Do your best impression of [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Do 10 jumping jacks", requiresPartner: false, type: 'solo' },
//         { text: "Play rock-paper-scissors with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Create a secret handshake with [partner]", requiresPartner: true, type: 'partner' }
//       ]
//     },
//     Hot: {
//       truth: [
//         { text: "What's your biggest romantic fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's the most adventurous thing you've done?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most embarrassing date story?", requiresPartner: false, type: 'solo' },
//         { text: "What's your ideal type in a partner?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest turn-off?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a 30-second shoulder massage", requiresPartner: true, type: 'partner' },
//         { text: "Slow dance with [partner] for one minute", requiresPartner: true, type: 'partner' },
//         { text: "Do your most seductive dance move", requiresPartner: false, type: 'solo' },
//         { text: "Let [partner] style your hair however they want", requiresPartner: true, type: 'partner' },
//         { text: "Do a trust fall with [partner]", requiresPartner: true, type: 'partner' }
//       ]
//     },
//     Spicy: {
//       truth: [
//         { text: "What's your most daring fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's the most intimate moment you've experienced?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest turn-on?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most adventurous experience?", requiresPartner: false, type: 'solo' },
//         { text: "What's your secret desire?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a sensual massage", requiresPartner: true, type: 'partner' },
//         { text: "Perform a seductive dance for [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Do a strip tease (keep it classy!)", requiresPartner: false, type: 'solo' },
//         { text: "Create a romantic moment with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a passionate kiss", requiresPartner: true, type: 'partner' }
//       ]
//     }
//   },
//   lovers: {
//     Mild: {
//       truth: [
//         { text: "What's your favorite romantic memory?", requiresPartner: false, type: 'solo' },
//         { text: "What's your ideal date night?", requiresPartner: false, type: 'solo' },
//         { text: "What's the most romantic thing someone's done for you?", requiresPartner: false, type: 'solo' },
//         { text: "What's your definition of true love?", requiresPartner: false, type: 'solo' },
//         { text: "What's your favorite way to show affection?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Feed [partner] something sweet", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a romantic nickname", requiresPartner: true, type: 'partner' },
//         { text: "Write a short love poem", requiresPartner: false, type: 'solo' },
//         { text: "Slow dance with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a gentle massage", requiresPartner: true, type: 'partner' }
//       ]
//     },
//     Hot: {
//       truth: [
//         { text: "What's your most memorable romantic moment?", requiresPartner: false, type: 'solo' },
//         { text: "What's your perfect romantic evening?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most memorable kiss?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest romantic fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's the most romantic place you've been to?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a sensual back massage", requiresPartner: true, type: 'partner' },
//         { text: "Blindfold [partner] and feed them something", requiresPartner: true, type: 'partner' },
//         { text: "Do a seductive dance", requiresPartner: false, type: 'solo' },
//         { text: "Create a romantic scene with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a passionate embrace", requiresPartner: true, type: 'partner' }
//       ]
//     },
//     Spicy: {
//       truth: [
//         { text: "What's your ultimate fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most intense romantic experience?", requiresPartner: false, type: 'solo' },
//         { text: "What's your secret desire?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most passionate moment?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest turn-on?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a passionate kiss", requiresPartner: true, type: 'partner' },
//         { text: "Do a lap dance for [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Show your best seductive move", requiresPartner: false, type: 'solo' },
//         { text: "Create an intimate moment with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a sensual massage", requiresPartner: true, type: 'partner' }
//       ]
//     }
//   },
//   "🍍": {
//     Mild: {
//       truth: [
//         { text: "What's your wildest fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest turn-on?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most daring experience?", requiresPartner: false, type: 'solo' },
//         { text: "What's your perfect romantic evening?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most memorable intimate moment?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a flirty lap dance", requiresPartner: true, type: 'partner' },
//         { text: "Whisper something seductive to [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Show your best flirty dance move", requiresPartner: false, type: 'solo' },
//         { text: "Create a romantic moment with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a playful massage", requiresPartner: true, type: 'partner' }
//       ]
//     },
//     Hot: {
//       truth: [
//         { text: "What's your most daring experience?", requiresPartner: false, type: 'solo' },
//         { text: "What's your ultimate fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's your biggest secret desire?", requiresPartner: false, type: 'solo' },
//         { text: "What's your most intense moment?", requiresPartner: false, type: 'solo' },
//         { text: "What's your perfect intimate evening?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] a sensual massage", requiresPartner: true, type: 'partner' },
//         { text: "Do a steamy dance with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Demonstrate your best seductive move", requiresPartner: false, type: 'solo' },
//         { text: "Create an intimate moment with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Give [partner] a passionate embrace", requiresPartner: true, type: 'partner' }
//       ]
//     },
//     Spicy: {
//       truth: [
//         { text: "What's your most intense fantasy?", requiresPartner: false, type: 'solo' },
//         { text: "What's your deepest secret desire?", requiresPartner: false, type: 'solo' },
//         { text: "What's your wildest experience?", requiresPartner: false, type: 'solo' },
//         { text: "What's your perfect passionate moment?", requiresPartner: false, type: 'solo' },
//         { text: "What's your ultimate intimate fantasy?", requiresPartner: false, type: 'solo' }
//       ],
//       dare: [
//         { text: "Give [partner] an intimate massage", requiresPartner: true, type: 'partner' },
//         { text: "Create a steamy moment with [partner]", requiresPartner: true, type: 'partner' },
//         { text: "Show your most seductive dance", requiresPartner: false, type: 'solo' },
//         { text: "Give [partner] a passionate kiss", requiresPartner: true, type: 'partner' },
//         { text: "Perform a sensual dance for [partner]", requiresPartner: true, type: 'partner' }
//       ]
//     }
//   }
// };

