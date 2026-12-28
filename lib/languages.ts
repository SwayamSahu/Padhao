/** The intersection of Sarvam Mayura, Bulbul, Saaras, and Document AI languages. */
export const LANGUAGES = [
  { code: "en-IN", name: "English", englishName: "English", letters: "A b c", initial: "A" },
  { code: "hi-IN", name: "हिन्दी", englishName: "Hindi", letters: "क ख ग", initial: "अ" },
  { code: "bn-IN", name: "বাংলা", englishName: "Bengali", letters: "ক খ গ", initial: "অ" },
  { code: "ta-IN", name: "தமிழ்", englishName: "Tamil", letters: "க ங ச", initial: "அ" },
  { code: "te-IN", name: "తెలుగు", englishName: "Telugu", letters: "క ఖ గ", initial: "అ" },
  { code: "mr-IN", name: "मराठी", englishName: "Marathi", letters: "क ख ग", initial: "अ" },
  { code: "gu-IN", name: "ગુજરાતી", englishName: "Gujarati", letters: "ક ખ ગ", initial: "અ" },
  { code: "kn-IN", name: "ಕನ್ನಡ", englishName: "Kannada", letters: "ಕ ಖ ಗ", initial: "ಅ" },
  { code: "ml-IN", name: "മലയാളം", englishName: "Malayalam", letters: "ക ഖ ഗ", initial: "അ" },
  { code: "pa-IN", name: "ਪੰਜਾਬੀ", englishName: "Punjabi", letters: "ਕ ਖ ਗ", initial: "ਅ" },
  { code: "od-IN", name: "ଓଡ଼ିଆ", englishName: "Odia", letters: "କ ଖ ଗ", initial: "ଅ" },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]["code"];
export const languageInfo = (code: LanguageCode) => LANGUAGES.find((item) => item.code === code)!;
