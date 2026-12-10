import "dotenv/config";

const getValue = (key:string) => {
   const val = process.env[key];
   return val
}

export const getGeminiKey = () => {
    const val = {
        getGeminiKey : getValue("GEMINI_API_KEY"),
        getGeminiModel : getValue("GEMINI_AI_MODEL")
    }
    return val
}
