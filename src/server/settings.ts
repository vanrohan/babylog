export const defaultDeepseekModel='deepseek-flash';
export const defaultAssistantModel='deepseek/deepseek-v4.1-flash-1017';
export const defaultTranscriptionModel='qwen/qwen3-asr-0.6b';

export const config={
 host:'127.0.0.1',port:3005,
 timeZone:'Europe/Berlin',
 publicOrigin:'',clientDirectory:'dist',
 authUsername:'',authPassword:'',
 deepseekApiKey:'',deepseekModel:defaultDeepseekModel,
 model:defaultAssistantModel,openrouterApiKey:'',
 llmBaseUrl:'https://openrouter.ai/api/v1',
 sttUrl:'',sttModel:'',sttLanguage:'en',speechDebugDir:'./data/speech-debug',
 ttsUrl:'',ttsVoice:'Emily.wav'
};

export function chatProvider(){
 const key=config.deepseekApiKey.trim();
 if(key)return {id:'deepseek',name:'DeepSeek',baseUrl:'https://api.deepseek.com',model:config.deepseekModel,key,keyName:'DEEPSEEK_API_KEY'};
 return {id:'openrouter',name:'OpenRouter',baseUrl:config.llmBaseUrl,model:config.model,key:config.openrouterApiKey.trim(),keyName:'OPENROUTER_API_KEY'};
}

export const assistantAvailable=()=>Boolean(chatProvider().key);

export const transcriptionAvailable=()=>assistantAvailable()&&Boolean(config.sttUrl||(chatProvider().id==='openrouter'&&config.sttModel));
