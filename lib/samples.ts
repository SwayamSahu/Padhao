import type { BookLang, Clip, Lesson } from "./types";
import type { BaseLang } from "./phrases";
import { COVER_IMAGES } from "./covers";

type Spoken = { summary: string; questions: { ask: string; reveal: string; learned: string }[] };
export type Sample = {
  id: string;
  bookLang: BookLang;
  title: string;
  image?: string;
  lines: string[];
  /** What Prism checks against, in English. */
  answers: { question: string; expected: string; evidenceLine: number }[];
  spoken: Record<BaseLang, Spoken>;
};

/** Original stories, so judges can try the app without a book. */
export const SAMPLES: Sample[] = [
  {
    id: "kite",
    bookLang: "en-IN",
    title: "The Red Kite",
    image: COVER_IMAGES.kite,
    lines: [
      "Meera's red kite was stuck in a mango tree.",
      "She pulled the string, but the kite did not move.",
      "Her friend Arjun brought a long bamboo stick.",
      "Together they pushed the kite free.",
      "Meera gave Arjun two mangoes to thank him.",
    ],
    answers: [
      { question: "Where was the kite stuck?", expected: "In a mango tree", evidenceLine: 1 },
      { question: "What did Arjun bring?", expected: "A long bamboo stick", evidenceLine: 3 },
      { question: "Why did Meera give Arjun mangoes?", expected: "To thank him for helping her get the kite free", evidenceLine: 5 },
    ],
    spoken: {
      "hi-IN": {
        summary: "मीरा की लाल पतंग आम के पेड़ में फँस गई। उसका दोस्त अर्जुन मदद करने आया। दोनों ने मिलकर पतंग छुड़ा ली।",
        questions: [
          { ask: "पतंग कहाँ फँस गई थी?", reveal: "पतंग आम के पेड़ में फँसी थी।", learned: "बच्चे ने समझा कि पतंग कहाँ फँसी थी।" },
          { ask: "अर्जुन क्या लेकर आया?", reveal: "अर्जुन बाँस की एक लंबी लकड़ी लाया।", learned: "बच्चे ने समझा कि अर्जुन ने मदद कैसे की।" },
          { ask: "मीरा ने अर्जुन को आम क्यों दिए?", reveal: "अर्जुन ने मदद की थी, इसलिए मीरा ने उसे आम देकर धन्यवाद कहा।", learned: "बच्चे ने समझा कि मीरा ने आम क्यों दिए।" },
        ],
      },
      "kn-IN": {
        summary: "ಮೀರಾಳ ಕೆಂಪು ಗಾಳಿಪಟ ಮಾವಿನ ಮರದಲ್ಲಿ ಸಿಕ್ಕಿಕೊಂಡಿತು. ಅವಳ ಗೆಳೆಯ ಅರ್ಜುನ ಸಹಾಯ ಮಾಡಿದ. ಇಬ್ಬರೂ ಸೇರಿ ಗಾಳಿಪಟವನ್ನು ಬಿಡಿಸಿದರು.",
        questions: [
          { ask: "ಗಾಳಿಪಟ ಎಲ್ಲಿ ಸಿಕ್ಕಿಕೊಂಡಿತ್ತು?", reveal: "ಗಾಳಿಪಟ ಮಾವಿನ ಮರದಲ್ಲಿ ಸಿಕ್ಕಿಕೊಂಡಿತ್ತು.", learned: "ಗಾಳಿಪಟ ಎಲ್ಲಿ ಸಿಕ್ಕಿಕೊಂಡಿತ್ತು ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
          { ask: "ಅರ್ಜುನ ಏನು ತಂದ?", reveal: "ಅರ್ಜುನ ಉದ್ದವಾದ ಬಿದಿರಿನ ಕೋಲು ತಂದ.", learned: "ಅರ್ಜುನ ಹೇಗೆ ಸಹಾಯ ಮಾಡಿದ ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
          { ask: "ಮೀರಾ ಅರ್ಜುನನಿಗೆ ಮಾವಿನ ಹಣ್ಣು ಯಾಕೆ ಕೊಟ್ಟಳು?", reveal: "ಸಹಾಯ ಮಾಡಿದ್ದಕ್ಕೆ ಧನ್ಯವಾದ ಹೇಳಲು ಮೀರಾ ಮಾವಿನ ಹಣ್ಣು ಕೊಟ್ಟಳು.", learned: "ಮೀರಾ ಮಾವಿನ ಹಣ್ಣು ಯಾಕೆ ಕೊಟ್ಟಳು ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
        ],
      },
      "en-IN": {
        summary: "Meera's red kite got stuck in a mango tree. Her friend Arjun came to help. Together they got it down.",
        questions: [
          { ask: "Where was the kite stuck?", reveal: "The kite was stuck in a mango tree.", learned: "Your child understood where the kite was stuck." },
          { ask: "What did Arjun bring?", reveal: "Arjun brought a long bamboo stick.", learned: "Your child understood how Arjun helped." },
          { ask: "Why did Meera give Arjun mangoes?", reveal: "Meera gave Arjun mangoes to thank him for helping.", learned: "Your child understood why Meera gave the mangoes." },
        ],
      },
    },
  },
  {
    id: "bird",
    bookLang: "hi-IN",
    title: "प्यासी चिड़िया",
    image: COVER_IMAGES.bird,
    lines: [
      "गर्मी के दिन एक छोटी चिड़िया बहुत प्यासी थी।",
      "वह नल पर बैठी, पर नल में पानी नहीं था।",
      "रानी ने आँगन में मिट्टी के कटोरे में पानी रखा।",
      "चिड़िया ने पानी पिया और मीठा गाना गाया।",
      "अब रानी रोज़ कटोरे में पानी भरती है।",
    ],
    answers: [
      { question: "Why could the bird not drink from the tap?", expected: "There was no water in the tap", evidenceLine: 2 },
      { question: "Where did Rani put the water?", expected: "In a clay bowl in the courtyard", evidenceLine: 3 },
      { question: "What does Rani do every day now?", expected: "She fills the bowl with water", evidenceLine: 5 },
    ],
    spoken: {
      "hi-IN": {
        summary: "गर्मी में एक चिड़िया बहुत प्यासी थी। रानी ने उसके लिए कटोरे में पानी रखा। चिड़िया ने पानी पीकर गाना गाया।",
        questions: [
          { ask: "चिड़िया नल से पानी क्यों नहीं पी सकी?", reveal: "नल में पानी नहीं था।", learned: "बच्चे ने समझा कि चिड़िया प्यासी क्यों रह गई।" },
          { ask: "रानी ने पानी कहाँ रखा?", reveal: "रानी ने आँगन में मिट्टी के कटोरे में पानी रखा।", learned: "बच्चे ने समझा कि रानी ने पानी कहाँ रखा।" },
          { ask: "अब रानी रोज़ क्या करती है?", reveal: "अब रानी रोज़ कटोरे में पानी भरती है।", learned: "बच्चे ने समझा कि रानी अब रोज़ क्या करती है।" },
        ],
      },
      "kn-IN": {
        summary: "ಬೇಸಿಗೆಯಲ್ಲಿ ಒಂದು ಹಕ್ಕಿಗೆ ತುಂಬಾ ಬಾಯಾರಿಕೆ ಆಗಿತ್ತು. ರಾಣಿ ಅದಕ್ಕೆ ಬಟ್ಟಲಲ್ಲಿ ನೀರು ಇಟ್ಟಳು. ಹಕ್ಕಿ ನೀರು ಕುಡಿದು ಹಾಡು ಹಾಡಿತು.",
        questions: [
          { ask: "ಹಕ್ಕಿಗೆ ನಲ್ಲಿಯಿಂದ ನೀರು ಕುಡಿಯಲು ಯಾಕೆ ಆಗಲಿಲ್ಲ?", reveal: "ನಲ್ಲಿಯಲ್ಲಿ ನೀರು ಇರಲಿಲ್ಲ.", learned: "ಹಕ್ಕಿಗೆ ನೀರು ಯಾಕೆ ಸಿಗಲಿಲ್ಲ ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
          { ask: "ರಾಣಿ ನೀರನ್ನು ಎಲ್ಲಿ ಇಟ್ಟಳು?", reveal: "ರಾಣಿ ಅಂಗಳದಲ್ಲಿ ಮಣ್ಣಿನ ಬಟ್ಟಲಲ್ಲಿ ನೀರು ಇಟ್ಟಳು.", learned: "ರಾಣಿ ನೀರು ಎಲ್ಲಿ ಇಟ್ಟಳು ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
          { ask: "ಈಗ ರಾಣಿ ಪ್ರತಿದಿನ ಏನು ಮಾಡುತ್ತಾಳೆ?", reveal: "ಈಗ ರಾಣಿ ಪ್ರತಿದಿನ ಬಟ್ಟಲಿಗೆ ನೀರು ತುಂಬಿಸುತ್ತಾಳೆ.", learned: "ರಾಣಿ ಪ್ರತಿದಿನ ಏನು ಮಾಡುತ್ತಾಳೆ ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
        ],
      },
      "en-IN": {
        summary: "On a hot day, a little bird was very thirsty. Rani put out a bowl of water. The bird drank and sang a sweet song.",
        questions: [
          { ask: "Why could the bird not drink from the tap?", reveal: "There was no water in the tap.", learned: "Your child understood why the bird stayed thirsty." },
          { ask: "Where did Rani put the water?", reveal: "Rani put the water in a clay bowl in the courtyard.", learned: "Your child understood where Rani put the water." },
          { ask: "What does Rani do every day now?", reveal: "Now Rani fills the bowl with water every day.", learned: "Your child understood what Rani does every day." },
        ],
      },
    },
  },
  {
    id: "pumpkin",
    bookLang: "kn-IN",
    title: "ಅಜ್ಜಿಯ ತೋಟ",
    image: COVER_IMAGES.pumpkin,
    lines: [
      "ಅಜ್ಜಿಯ ತೋಟದಲ್ಲಿ ಒಂದು ದೊಡ್ಡ ಕುಂಬಳಕಾಯಿ ಬೆಳೆಯಿತು.",
      "ರವಿ ಅದನ್ನು ಎತ್ತಲು ಹೋದ, ಆದರೆ ಅದು ತುಂಬಾ ಭಾರವಾಗಿತ್ತು.",
      "ಅವನು ತನ್ನ ತಂಗಿಯನ್ನು ಸಹಾಯಕ್ಕೆ ಕರೆದ.",
      "ಇಬ್ಬರೂ ಸೇರಿ ಕುಂಬಳಕಾಯಿಯನ್ನು ಮನೆಗೆ ತಂದರು.",
      "ಅಜ್ಜಿ ಎಲ್ಲರಿಗೂ ಸಿಹಿ ಪಾಯಸ ಮಾಡಿದರು.",
    ],
    answers: [
      { question: "What grew in grandmother's garden?", expected: "A big pumpkin", evidenceLine: 1 },
      { question: "Why could Ravi not lift the pumpkin?", expected: "It was too heavy", evidenceLine: 2 },
      { question: "What did grandmother make for everyone?", expected: "Sweet payasa (a sweet dish, kheer)", evidenceLine: 5 },
    ],
    spoken: {
      "hi-IN": {
        summary: "दादी के बगीचे में एक बड़ा कद्दू उगा। रवि और उसकी बहन मिलकर उसे घर लाए। दादी ने सबके लिए मीठी खीर बनाई।",
        questions: [
          { ask: "दादी के बगीचे में क्या उगा?", reveal: "दादी के बगीचे में एक बड़ा कद्दू उगा।", learned: "बच्चे ने समझा कि बगीचे में क्या उगा।" },
          { ask: "रवि कद्दू क्यों नहीं उठा पाया?", reveal: "कद्दू बहुत भारी था।", learned: "बच्चे ने समझा कि रवि को मदद क्यों चाहिए थी।" },
          { ask: "दादी ने सबके लिए क्या बनाया?", reveal: "दादी ने सबके लिए मीठी खीर बनाई।", learned: "बच्चे ने समझा कि दादी ने क्या बनाया।" },
        ],
      },
      "kn-IN": {
        summary: "ಅಜ್ಜಿಯ ತೋಟದಲ್ಲಿ ದೊಡ್ಡ ಕುಂಬಳಕಾಯಿ ಬೆಳೆಯಿತು. ರವಿ ಮತ್ತು ಅವನ ತಂಗಿ ಸೇರಿ ಅದನ್ನು ಮನೆಗೆ ತಂದರು. ಅಜ್ಜಿ ಎಲ್ಲರಿಗೂ ಪಾಯಸ ಮಾಡಿದರು.",
        questions: [
          { ask: "ಅಜ್ಜಿಯ ತೋಟದಲ್ಲಿ ಏನು ಬೆಳೆಯಿತು?", reveal: "ಅಜ್ಜಿಯ ತೋಟದಲ್ಲಿ ಒಂದು ದೊಡ್ಡ ಕುಂಬಳಕಾಯಿ ಬೆಳೆಯಿತು.", learned: "ತೋಟದಲ್ಲಿ ಏನು ಬೆಳೆಯಿತು ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
          { ask: "ರವಿಗೆ ಕುಂಬಳಕಾಯಿಯನ್ನು ಎತ್ತಲು ಯಾಕೆ ಆಗಲಿಲ್ಲ?", reveal: "ಕುಂಬಳಕಾಯಿ ತುಂಬಾ ಭಾರವಾಗಿತ್ತು.", learned: "ರವಿಗೆ ಸಹಾಯ ಯಾಕೆ ಬೇಕಿತ್ತು ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
          { ask: "ಅಜ್ಜಿ ಎಲ್ಲರಿಗೂ ಏನು ಮಾಡಿದರು?", reveal: "ಅಜ್ಜಿ ಎಲ್ಲರಿಗೂ ಸಿಹಿ ಪಾಯಸ ಮಾಡಿದರು.", learned: "ಅಜ್ಜಿ ಏನು ಮಾಡಿದರು ಎಂದು ಮಗುವಿಗೆ ಅರ್ಥವಾಗಿದೆ." },
        ],
      },
      "en-IN": {
        summary: "A big pumpkin grew in grandmother's garden. Ravi and his sister carried it home together. Grandmother made sweet payasa for everyone.",
        questions: [
          { ask: "What grew in grandmother's garden?", reveal: "A big pumpkin grew in grandmother's garden.", learned: "Your child understood what grew in the garden." },
          { ask: "Why could Ravi not lift the pumpkin?", reveal: "The pumpkin was too heavy.", learned: "Your child understood why Ravi needed help." },
          { ask: "What did grandmother make for everyone?", reveal: "Grandmother made sweet payasa for everyone.", learned: "Your child understood what grandmother made." },
        ],
      },
    },
  },
];

export const findSample = (id: string) => SAMPLES.find((s) => s.id === id);

export function sampleLesson(sample: Sample, lang: BaseLang): Lesson {
  const spoken = sample.spoken[lang];
  const clip = (text: string, part: string): Clip => ({ text, lang, id: `${lang}-${sample.id}-${part}` });
  return {
    id: sample.id,
    title: sample.title,
    lines: sample.lines,
    lineClips: sample.lines.map((text, i) => ({ text, lang: sample.bookLang, id: `${sample.bookLang}-${sample.id}-line${i + 1}` })),
    bookLang: sample.bookLang,
    summary: clip(spoken.summary, "summary"),
    questions: spoken.questions.map((q, i) => ({
      ask: clip(q.ask, `ask${i + 1}`),
      reveal: clip(q.reveal, `reveal${i + 1}`),
      learned: clip(q.learned, `learned${i + 1}`),
      evidenceLine: sample.answers[i].evidenceLine,
      grading: { kind: "sample", sampleId: sample.id, index: i },
    })),
  };
}
