import type { Clip } from "./types";

export type BaseLang = "hi-IN" | "kn-IN" | "en-IN";

/**
 * Everything the phone says that isn't about a particular page.
 * No line assumes the child is a boy or a girl.
 */
export const PHRASES = {
  "hi-IN": {
    welcome: "नमस्ते! किताब के पन्ने की फ़ोटो लेने के लिए कैमरा छुइए। या नीचे कोई पाठ, कविता या कहानी चुनिए।",
    letters: "किताब के अक्षर इनमें से किसके जैसे दिखते हैं? वही बटन छुइए, फिर पूरे पन्ने की साफ़ फ़ोटो लीजिए।",
    wait: "मैं पन्ना पढ़ रही हूँ। थोड़ा रुकिए।",
    aboutPage: "इस पन्ने में यह बात है।",
    readFirst: "अब बच्चे से पन्ना ज़ोर से पढ़वाइए। जब पढ़ना हो जाए, तो हरा बटन छुइए।",
    askChild: "बच्चे से यह पूछिए।",
    record: "जब बच्चा जवाब दे, तब नीला माइक छुइए। जवाब पूरा होने पर फिर से छुइए।",
    praise: "बिल्कुल सही! बच्चे को शाबाशी दीजिए।",
    reread: "अभी पूरा सही नहीं है। बच्चे को फ़ोन पर पीली लाइन दिखाइए और फिर से पढ़ने को कहिए। उसके बाद यही सवाल दोबारा पूछिए।",
    explain: "जवाब ठीक से समझ नहीं आया। बच्चे से कहिए कि एक बार और समझाकर बताए।",
    reveal: "कोई बात नहीं। अब आप बच्चे को यह बताइए।",
    finishAll: "बहुत बढ़िया! बच्चे ने पूरा पन्ना समझ लिया।",
    finishSome: "अच्छी मेहनत हुई! बच्चे ने ये बातें समझ लीं।",
    finishNone: "आज का पन्ना थोड़ा मुश्किल था। कोई बात नहीं।",
    practise: "पीली लाइनें कल एक बार फिर साथ में पढ़िए।",
    goodnight: "आज आप टीचर बने। शाबाश!",
    noText: "फ़ोटो में लिखाई साफ़ नहीं दिखी। अच्छी रोशनी में, पास से फिर फ़ोटो लीजिए।",
    noMic: "माइक चालू नहीं हुआ। फ़ोन पूछे, तो माइक की इजाज़त दीजिए।",
    error: "कुछ गड़बड़ हो गई। थोड़ी देर में फिर कोशिश कीजिए।",
  },
  "kn-IN": {
    welcome: "ನಮಸ್ಕಾರ! ಪುಸ್ತಕದ ಪುಟದ ಫೋಟೋ ತೆಗೆಯಲು ಕ್ಯಾಮೆರಾ ಒತ್ತಿ. ಅಥವಾ ಕೆಳಗೆ ಪಾಠ, ಕವಿತೆ ಅಥವಾ ಕಥೆಯನ್ನು ಆರಿಸಿ.",
    letters: "ಪುಸ್ತಕದ ಅಕ್ಷರಗಳು ಇವುಗಳಲ್ಲಿ ಯಾವುದರ ತರಹ ಕಾಣುತ್ತವೆ? ಅದೇ ಗುಂಡಿ ಒತ್ತಿ. ಆಮೇಲೆ ಇಡೀ ಪುಟದ ಫೋಟೋ ತೆಗೆಯಿರಿ.",
    wait: "ನಾನು ಪುಟ ಓದುತ್ತಿದ್ದೇನೆ. ಸ್ವಲ್ಪ ಕಾಯಿರಿ.",
    aboutPage: "ಈ ಪುಟದಲ್ಲಿ ಹೀಗಿದೆ.",
    readFirst: "ಈಗ ಮಗುವಿಗೆ ಪುಟವನ್ನು ಜೋರಾಗಿ ಓದಲು ಹೇಳಿ. ಓದಿ ಮುಗಿದ ಮೇಲೆ ಹಸಿರು ಗುಂಡಿ ಒತ್ತಿ.",
    askChild: "ಮಗುವಿಗೆ ಈ ಪ್ರಶ್ನೆ ಕೇಳಿ.",
    record: "ಮಗು ಉತ್ತರ ಹೇಳುವಾಗ ನೀಲಿ ಮೈಕ್ ಒತ್ತಿ. ಹೇಳಿ ಮುಗಿದ ಮೇಲೆ ಮತ್ತೆ ಒತ್ತಿ.",
    praise: "ಸರಿಯಾದ ಉತ್ತರ! ಮಗುವಿಗೆ ಶಭಾಷ್ ಹೇಳಿ.",
    reread: "ಇನ್ನೂ ಪೂರ್ತಿ ಸರಿಯಾಗಿಲ್ಲ. ಫೋನಿನಲ್ಲಿರುವ ಹಳದಿ ಸಾಲನ್ನು ಮಗುವಿಗೆ ತೋರಿಸಿ, ಮತ್ತೆ ಓದಲು ಹೇಳಿ. ಆಮೇಲೆ ಅದೇ ಪ್ರಶ್ನೆ ಕೇಳಿ.",
    explain: "ಉತ್ತರ ಸರಿಯಾಗಿ ಗೊತ್ತಾಗಲಿಲ್ಲ. ಇನ್ನೊಂದು ಸಲ ಬಿಡಿಸಿ ಹೇಳಲು ಮಗುವಿಗೆ ಹೇಳಿ.",
    reveal: "ಪರವಾಗಿಲ್ಲ. ಈಗ ನೀವು ಮಗುವಿಗೆ ಇದನ್ನು ಹೇಳಿ.",
    finishAll: "ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ! ಮಗುವಿಗೆ ಇಡೀ ಪುಟ ಅರ್ಥವಾಗಿದೆ.",
    finishSome: "ಒಳ್ಳೆಯ ಪ್ರಯತ್ನ! ಮಗುವಿಗೆ ಈ ವಿಷಯಗಳು ಅರ್ಥವಾಗಿವೆ.",
    finishNone: "ಇವತ್ತಿನ ಪುಟ ಸ್ವಲ್ಪ ಕಷ್ಟವಾಗಿತ್ತು. ಪರವಾಗಿಲ್ಲ.",
    practise: "ಹಳದಿ ಸಾಲುಗಳನ್ನು ನಾಳೆ ಇನ್ನೊಂದು ಸಲ ಜೊತೆಯಲ್ಲಿ ಓದಿ.",
    goodnight: "ಇವತ್ತು ನೀವೇ ಟೀಚರ್. ಶಭಾಷ್!",
    noText: "ಫೋಟೋದಲ್ಲಿ ಅಕ್ಷರಗಳು ಸರಿಯಾಗಿ ಕಾಣಲಿಲ್ಲ. ಒಳ್ಳೆಯ ಬೆಳಕಿನಲ್ಲಿ, ಹತ್ತಿರದಿಂದ ಮತ್ತೆ ಫೋಟೋ ತೆಗೆಯಿರಿ.",
    noMic: "ಮೈಕ್ ಆನ್ ಆಗಲಿಲ್ಲ. ಫೋನ್ ಕೇಳಿದಾಗ ಮೈಕ್‌ಗೆ ಅನುಮತಿ ಕೊಡಿ.",
    error: "ಏನೋ ತೊಂದರೆ ಆಯಿತು. ಸ್ವಲ್ಪ ಹೊತ್ತಿನ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  },
  "en-IN": {
    welcome: "Hello! Touch the camera to photograph a book page, or choose a lesson, poem, or story below.",
    letters: "Which of these looks like the letters in the book? Touch that one, then take a clear photo of the whole page.",
    wait: "I am reading the page. Please wait a moment.",
    aboutPage: "Here is what this page says.",
    readFirst: "Now ask your child to read the page aloud. When they finish, touch the green button.",
    askChild: "Ask your child this.",
    record: "When your child answers, touch the blue microphone. Touch it again when they finish.",
    praise: "That is correct! Praise your child.",
    reread: "Not quite yet. Show your child the yellow line on the phone and ask them to read it again. Then ask the same question.",
    explain: "I could not follow that answer. Ask your child to explain it one more time.",
    reveal: "That is all right. Now tell your child this.",
    finishAll: "Wonderful! Your child understood the whole page.",
    finishSome: "Good effort! Here is what your child understood.",
    finishNone: "Today's page was a little hard. That is all right.",
    practise: "Read the yellow lines together once more tomorrow.",
    goodnight: "Tonight, you were the teacher. Well done!",
    noText: "I could not see the words clearly. Take the photo again, closer and in good light.",
    noMic: "The microphone did not start. If the phone asks, please allow it.",
    error: "Something went wrong. Please try again in a little while.",
  },
} satisfies Record<BaseLang, Record<string, string>>;

export type PhraseKey = keyof (typeof PHRASES)["en-IN"];

export const phrase = (lang: BaseLang, key: PhraseKey): Clip => ({
  text: PHRASES[lang][key], lang, id: `${lang}-${key}`,
});

export const phraseKeys = Object.keys(PHRASES["en-IN"]) as PhraseKey[];
