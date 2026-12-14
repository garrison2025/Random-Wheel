export const preferenceVersion:string;
export function writePreference(storage:Storage|undefined,lang:string):boolean;
export function mountLanguagePreference(options:{primary:string;navigation:Element|null;notice:Element|null;messages:Record<string,{message:string;accept:string;dismiss:string}>}):{lang:string;path:string}|null;
