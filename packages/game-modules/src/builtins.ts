import type { GameModule } from "@gameon/game-sdk";
import { gameContent, type SampleItem } from "./content";
import { isComplete, isHit, letterOf, letterPoints, letterRefusal, maskPhrase, PHRASE_POINTS, WRONG_LETTER_WAIT_MS } from "./spinAndSolve";
import { endTurn, isLastTurn, startTurns, turnView, wordAction, type WordSide, type WordTurns } from "./describeTheWord";
import type { Language, Participant } from "@gameon/types";
import { allOpened, giftAction, giftBoxes, giftView, openedGift, pickRefusal, wrapGifts, type Gifts } from "./mysteryGifts";
import { isPartyGame, partyAction, partyGames, partyPrompt, partyView, refereeEndsRound, scoreCue } from "./partyGames";

export type ChallengeState = {
  gameId: string;
  startedAt: number | null;
  expired: boolean;
  index: number;
  revealed: boolean;
  selectedIds: string[];
  revealedLetters: string[];
  claimedBoxIds: string[];
  selectedBoxId?: string;
  responses: Record<string, { value: string; submittedAt: number }>;
  adjudication: Record<string, "CORRECT" | "INCORRECT">;
  items: SampleItem[];
  /** Spin & Solve: when each player may guess again after a wrong letter. */
  waits?: Record<string, number>;
  /** Describe the Word: the teams and whose turn it is. */
  turns?: WordTurns;
  /** Mystery Gifts: what is in the boxes and who is picking. */
  gifts?: Gifts;
  /** Party games only. Rooms saved before these games existed do not have them. */
  sideIds?: string[];
  outIds?: string[];
  goals?: Record<string, number>;
};

const metadata = {
  "fastest-finger": { title:{en:"Fastest Finger",el:"Το Πιο Γρήγορο Δάχτυλο"},description:{en:"Everyone answers bilingual questions simultaneously.",el:"Όλοι απαντούν ταυτόχρονα σε δίγλωσσες ερωτήσεις."},type:"digital",languageCompatibility:"parallel_bilingual",defaultDurationSec:30,supportsAudienceVoting:true,minPlayers:1,maxPlayers:100 },
  "picture-duel": { title:{en:"Picture Duel",el:"Μονομαχία Εικόνων"},description:{en:"Two contestants identify a sequence of visual prompts.",el:"Δύο παίκτες αναγνωρίζουν μια σειρά εικόνων."},type:"digital",languageCompatibility:"all",defaultDurationSec:45,supportsAudienceVoting:true,minPlayers:2,maxPlayers:2 },
  "who-is-it": { title:{en:"Who Is It?",el:"Ποιος Είναι;"},description:{en:"Guess a person or character from a photo and clue.",el:"Μαντέψτε πρόσωπο ή χαρακτήρα από φωτογραφία και στοιχείο."},type:"digital",languageCompatibility:"parallel_bilingual",defaultDurationSec:30,supportsAudienceVoting:true,minPlayers:1,maxPlayers:100 },
  "spin-and-solve": { title:{en:"Spin & Solve",el:"Γύρισε και Λύσε"},description:{en:"Reveal a hidden phrase letter by letter.",el:"Αποκαλύψτε μια κρυφή φράση γράμμα προς γράμμα."},type:"hybrid",languageCompatibility:"parallel_bilingual",defaultDurationSec:60,supportsAudienceVoting:true,minPlayers:1,maxPlayers:100 },
  "describe-the-word": { title:{en:"Describe the Word",el:"Περιέγραψε τη Λέξη"},description:{en:"A clue giver describes a secret word to teammates.",el:"Ένας παίκτης περιγράφει τη μυστική λέξη στην ομάδα."},type:"physical",languageCompatibility:"same_language_only",defaultDurationSec:60,supportsAudienceVoting:true,minPlayers:2,maxPlayers:12 },
  "find-it-first": { title:{en:"Find It First",el:"Βρες το Πρώτος"},description:{en:"Contestants race to find a room item.",el:"Οι παίκτες τρέχουν να βρουν ένα αντικείμενο στον χώρο."},type:"physical",languageCompatibility:"all",defaultDurationSec:45,supportsAudienceVoting:true,minPlayers:1,maxPlayers:6 },
  "cup-tower": { title:{en:"Cup Tower",el:"Πύργος από Ποτήρια"},description:{en:"Build the tallest stable cup tower against the clock.",el:"Χτίστε τον ψηλότερο σταθερό πύργο από ποτήρια με χρονόμετρο."},type:"physical",languageCompatibility:"all",defaultDurationSec:60,supportsAudienceVoting:true,minPlayers:2,maxPlayers:4 },
  "comeback-challenge": { title:{en:"Comeback Challenge",el:"Πρόκληση Επιστροφής"},description:{en:"Eliminated players compete for a place back in the game.",el:"Οι αποκλεισμένοι παίκτες διεκδικούν την επιστροφή τους."},type:"digital",languageCompatibility:"parallel_bilingual",defaultDurationSec:20,supportsAudienceVoting:true,minPlayers:1,maxPlayers:100 },
  "mystery-gifts": { title:{en:"Mystery Gifts",el:"Μυστικά Δώρα"},description:{en:"Choose a numbered box to reveal a gift or effect.",el:"Επιλέξτε ένα αριθμημένο κουτί για να αποκαλύψετε δώρο ή έκπληξη."},type:"hybrid",languageCompatibility:"all",defaultDurationSec:0,supportsAudienceVoting:true,minPlayers:1,maxPlayers:12 },
  "grand-final": { title:{en:"Grand Final",el:"Μεγάλος Τελικός"},description:{en:"A multi-stage championship for the finalists.",el:"Ένα πολυσταδιακό πρωτάθλημα για τους φιναλίστ."},type:"hybrid",languageCompatibility:"parallel_bilingual",defaultDurationSec:45,supportsAudienceVoting:true,minPlayers:2,maxPlayers:4 },
  ...partyGames,
} as const;

function itemFor(state: ChallengeState) { return state.items[state.index % Math.max(1, state.items.length)] ?? { prompt:{en:"Ready?",el:"Έτοιμοι;"} }; }
function translated(value: {en:string;el:string}|undefined, lang:Language) { return value?.[lang] ?? ""; }
function normalize(v: unknown) { return String(v ?? "").normalize("NFKC").trim().toLocaleLowerCase(); }
function isRight(item: SampleItem, value: string) { return !!item.answer&&[item.answer.en,item.answer.el].some(x=>normalize(x)===normalize(value)); }
/** Anyone in the room can send an answer, but only the contestants decide when a question is over. */
function isContestant(state: ChallengeState, id: string) { return !state.selectedIds.length||state.selectedIds.includes(id); }
function contestantsRight(state: ChallengeState) { return Object.keys(state.responses).filter(id=>isContestant(state,id)&&isRight(itemFor(state),state.responses[id]!.value)); }
/** Every contestant gets to answer, and speed decides the points. */
const everyoneAnswers=(gameId: string)=>gameId==="fastest-finger"||gameId==="grand-final";
/** Contestants who can still answer. Someone who left must not hold up the rest. */
function stillToAnswer(state: ChallengeState, players?: readonly Participant[]) {
  return state.selectedIds.filter(id=>{
    if(id in state.responses) return false;
    if(!players) return true;
    const person=players.find(p=>p.id===id);
    return !!person?.connected&&person.status!=="KICKED"&&person.status!=="REJECTED";
  });
}
/** Describe the Word starts somewhere new each time, so playing twice does not repeat the words. */
function firstPrompt(gameId: string, count: number, random=0) { return gameId==="describe-the-word"?Math.floor(random*count):partyPrompt(gameId,count,null,random); }
function initial(gameId: string): ChallengeState { return { gameId,startedAt:null,expired:false,index:0,revealed:false,selectedIds:[],revealedLetters:[],claimedBoxIds:[],responses:{},adjudication:{},items:gameContent[gameId] ?? [] }; }
function makeModule(gameId: keyof typeof metadata): GameModule<ChallengeState> {
  const meta = metadata[gameId];
  return {
    id:gameId,...meta,
    createInitialState:()=>initial(gameId),
    onStart:(state,context)=>{
      const config=context.config as {items?:SampleItem[]}|undefined;
      const supplied=config?.items?.filter(x=>x && x.prompt && x.prompt.en && x.prompt.el);
      const items=supplied?.length?supplied:gameContent[gameId]??[];
      return { ...initial(gameId),items,startedAt:context.now,index:firstPrompt(gameId,items.length,context.random),...(gameId==="mystery-gifts"?{gifts:wrapGifts(items.length,context.random)}:{}) };
    },
    onPlayerInput:(state,participantId,input,context)=>{
      const value=typeof input==="string"?input:String((input as {answer?:unknown;choice?:unknown;letter?:unknown;boxId?:unknown})?.answer??(input as {choice?:unknown})?.choice??(input as {letter?:unknown})?.letter??(input as {boxId?:unknown})?.boxId??"");
      const responses={...state.responses,[participantId]:{value:value.slice(0,250),submittedAt:context.now}};
      if(gameId==="mystery-gifts") return {...state,responses,revealed:false,selectedBoxId:value};
      if(gameId==="spin-and-solve" && value) {
        const letter=letterOf(value);
        const waits=isHit(itemFor(state),letter)?state.waits:{...state.waits,[participantId]:context.now+WRONG_LETTER_WAIT_MS};
        return {...state,responses,waits,revealedLetters:[...new Set([...state.revealedLetters,letter])]};
      }
      return {...state,responses};
    },
    refuseInput:gameId==="spin-and-solve"?(state,participantId,input,context)=>
      letterRefusal(typeof input==="string"?input:String((input as {answer?:unknown})?.answer??""),state.revealedLetters,state.waits?.[participantId]??0,context.now):gameId==="describe-the-word"?()=>"Say it out loud. The host is listening":gameId==="comeback-challenge"?(state,participantId)=>
        !isContestant(state,participantId)?"Only eliminated players can answer":participantId in state.responses?"You already submitted an answer for this prompt":undefined
      :gameId==="mystery-gifts"?(state,participantId,input)=>pickRefusal(state,participantId,String((input as {boxId?:unknown}|null)?.boxId??input)):undefined,
    onTimerExpire:(state,context)=>gameId==="describe-the-word"?endTurn(state,context):{...state,expired:true},
    onHostAction:(state,action,context)=>{
      const payload=(action.payload??{}) as {participantIds?:string[];sideIds?:string[];sides?:Array<Omit<WordSide,"words">>;participantId?:string;letter?:string;correct?:boolean};
      if(isPartyGame(gameId)) {
        const next=partyAction(gameId,state,action,context);
        if(next) return next;
      }
      if(gameId==="mystery-gifts") {
        const next=giftAction(state,action,context);
        if(next) return next;
      }
      if(gameId==="describe-the-word") {
        const next=wordAction(state,action,context);
        if(next) return next;
        if(action.type==="selection-confirmed") {
          const ids=payload.participantIds??[];
          return {...state,selectedIds:ids,startedAt:context.now,turns:startTurns(payload.sides?.length?payload.sides:[{id:"all",memberIds:ids}],context)};
        }
      }
      if(action.type==="selection-confirmed") return {...state,selectedIds:payload.participantIds??[],sideIds:payload.sideIds??payload.participantIds??[],startedAt:context.now};
      if(action.type==="next-prompt"||action.type==="next-image"||action.type==="next-stage") return {...state,index:(state.index+1)%Math.max(1,state.items.length),
        // Whoever won their place back leaves the next question to the others.
        ...(gameId==="comeback-challenge"?{selectedIds:state.selectedIds.filter(id=>!contestantsRight(state).includes(id))}:{}),
        revealed:false,selectedBoxId:undefined,responses:{},adjudication:{},revealedLetters:[],waits:{},startedAt:context.now,expired:false};
      if(action.type==="reveal") return {...state,revealed:true};
      if(action.type==="letter"&&payload.letter) return {...state,revealedLetters:[...new Set([...state.revealedLetters,letterOf(payload.letter)])]};
      if(action.type==="adjudicate"&&payload.participantId) return {...state,adjudication:{...state.adjudication,[payload.participantId]:payload.correct?"CORRECT":"INCORRECT"}};
      return state;
    },
    isSolved:(state,context)=>{
      // Everyone who is right scores by speed, so one quick answer must not shut out the rest.
      // Once the answer is on the TV the question has to close, or people could copy it.
      if(everyoneAnswers(gameId))
        return state.revealed||(state.selectedIds.some(id=>id in state.responses)&&!stillToAnswer(state,context?.players).length);
      // Gifts have no right answer; the game is over once every box is open.
      if(gameId==="mystery-gifts") return allOpened(state);
      // The words keep coming until the buzzer.
      if(gameId==="describe-the-word") return false;
      if(Object.values(state.adjudication).includes("CORRECT")) return true;
      const item=itemFor(state);
      if(gameId==="spin-and-solve"&&item.word) return state.revealed||isComplete(item,state.revealedLetters);
      return contestantsRight(state).length>0;
    },
    closingCue:everyoneAnswers(gameId)?state=>Object.values(state.responses).some(r=>isRight(itemFor(state),r.value))?"correct":"buzzer"
      :gameId==="spin-and-solve"?state=>Object.values(state.adjudication).includes("CORRECT")||isComplete(itemFor(state),state.revealedLetters)?"correct":"buzzer":gameId==="mystery-gifts"?()=>"gift":undefined,
    hasNextPrompt:gameId==="describe-the-word"?state=>!isLastTurn(state.turns):gameId==="mystery-gifts"?()=>false
      :gameId==="comeback-challenge"?state=>state.index+1<state.items.length&&state.selectedIds.some(id=>!contestantsRight(state).includes(id)):gameId==="cup-balance-battle"?state=>!Object.values(state.adjudication).includes("CORRECT"):undefined,
    scoreCue:scoreCue(gameId),
    // When the building, swinging or pumping stops, the host still has to judge who was best.
    // In Describe the Word the next describer has to come to the front first.
    waitsForHost:state=>refereeEndsRound(gameId)||(gameId==="describe-the-word"&&!isLastTurn(state.turns)),
    winners:isPartyGame(gameId)?state=>Object.keys(state.adjudication).filter(id=>state.adjudication[id]==="CORRECT"):undefined,
    scorePlayerInput:(state,participantId,input,context)=>{
      const answer=typeof input==="string"?input:String((input as {answer?:unknown;choice?:unknown})?.answer??(input as {choice?:unknown})?.choice??"");
      const item=itemFor(state);
      const correct=!!item.answer && [item.answer.en,item.answer.el].some(x=>normalize(x)===normalize(answer));
      if(gameId==="spin-and-solve"){
        // Contestants score every letter they find. The one that completes the phrase wins it.
        const points=letterPoints(item,state.revealedLetters,answer);
        const contestant=context.players.find(p=>p.id===participantId)?.category==="EMPLOYEE"&&state.selectedIds.includes(participantId);
        return contestant?{employeePoints:points,audiencePoints:0}:{employeePoints:0,audiencePoints:points===PHRASE_POINTS?10:0};
      }
      if(!correct) return {employeePoints:0,audiencePoints:0};
      const person=context.players.find(p=>p.id===participantId);
      if(gameId==="comeback-challenge") {
        const alreadyCorrect=contestantsRight(state).some(id=>id!==participantId);
        return {employeePoints:0,audiencePoints:0,reinstate:isContestant(state,participantId) && !alreadyCorrect && person?.competitionStatus==="ELIMINATED"};
      }
      const selected=state.selectedIds.includes(participantId);
      // Same reward as the host's "Correct +100", given the moment the answer lands.
      if(gameId==="picture-duel"||gameId==="who-is-it")
        return person?.category==="EMPLOYEE"&&selected?{employeePoints:100,audiencePoints:0}:{employeePoints:0,audiencePoints:10};
      if(gameId!=="fastest-finger"&&gameId!=="grand-final") return {employeePoints:0,audiencePoints:0};
      const elapsed=Math.max(0,context.now-(state.startedAt??context.now));
      const speed=Math.max(10,Math.round(100*(1-Math.min(1,elapsed/(meta.defaultDurationSec*1000))*.7)));
      // The last stage of the final counts double, so nobody is out of reach before it.
      const stakes=gameId==="grand-final"&&state.items.length>1&&state.index===state.items.length-1?2:1;
      return person?.category==="EMPLOYEE"&&selected?{employeePoints:speed*stakes,audiencePoints:0}:{employeePoints:0,audiencePoints:10};
    },
    getPublicState:state=>{
      const item=itemFor(state);
      const boxes=state.gameId==="mystery-gifts"?giftBoxes(state):undefined;
      let puzzle: string|undefined;
      if(state.gameId==="spin-and-solve"&&item.word) puzzle=`${maskPhrase(item.word.en,state.revealedLetters)} / ${maskPhrase(item.word.el,state.revealedLetters)}`;
      const publicReveal=gameId==="mystery-gifts"?openedGift(state)?.reward?.en:state.revealed?translated(item.answer,"en")||translated(item.word,"en"):undefined;
      return {
        gameId:state.gameId,category:translated(item.category,"en"),
        prompt:translated(item.prompt,"en"),promptEl:translated(item.prompt,"el"),options:item.options?.en,optionsEl:item.options?.el,optionImages:item.optionImages,
        image:item.image,hint:item.hint?.en,hintEl:item.hint?.el,puzzle,puzzleCategory:translated(item.category,"en"),
        stage:translated(item.category,"en"),round:state.index+1,
        boxes,reveal:publicReveal,
        ...(gameId==="mystery-gifts"?{gift:giftView(state),revealEl:openedGift(state)?.reward?.el}:{}),
        turn:gameId==="describe-the-word"?turnView(state):undefined,
        promptIndex:state.gifts?.step??state.index,finalistIds:state.selectedIds,...partyView(gameId,state),
      };
    },
    getHostPrivateState:state=>state,
    getPlayerState:(state,participantId,language)=>{
      const item=itemFor(state),describing=gameId==="describe-the-word",secret=describing&&!state.expired&&state.turns?.giverId===participantId;
      return {
        gameId:state.gameId,category:translated(item.category,language),prompt:describing&&!secret?undefined:translated(item.prompt,language),turn:describing?turnView(state):undefined,
        options:item.options?.[language],optionImages:item.optionImages,image:item.image,hint:translated(item.hint,language),
        puzzle:state.gameId==="spin-and-solve"&&item.word?maskPhrase(item.word[language],state.revealedLetters):undefined,
        puzzleCategory:translated(item.category,language),stage:translated(item.category,language),round:state.index+1,
        boxes:state.gameId==="mystery-gifts"?giftBoxes(state):undefined,
        ...(gameId==="mystery-gifts"?{gift:giftView(state),reveal:openedGift(state)?.reward?.[language]}:{}),
        secretWord:secret?translated(item.word,language):undefined,taboo:secret?item.taboo?.[language]:undefined,
        submitted:gameId!=="spin-and-solve"&&participantId in state.responses,
        ...(gameId==="spin-and-solve"?{triedLetters:state.revealedLetters,waitUntil:state.waits?.[participantId]}:{}),promptIndex:state.gifts?.step??state.index,finalistIds:state.selectedIds,...partyView(gameId,state),
      };
    },
  };
}

export const gameModules: GameModule<ChallengeState>[] = (Object.keys(metadata) as Array<keyof typeof metadata>).map(makeModule);
