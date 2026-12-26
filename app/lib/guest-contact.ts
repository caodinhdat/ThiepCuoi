/** Only allow ordinary Vietnamese phone numbers, never arbitrary tel: parameters. */
export function normalizeGuestContact(value:unknown):string|null{
 if(typeof value!=="string"||value.length>24||!/^[0-9+ ().-]+$/.test(value))return null;
 const phone=value.replace(/[ ().-]/g,"");
 return /^(?:0\d{9,10}|\+84\d{9,10})$/.test(phone)?phone:null;
}
export function parseGuestContact(enabled:unknown,phone:unknown):{contactEnabled:boolean;contactPhone:string}|null{
 if(enabled!==undefined&&typeof enabled!=="boolean")return null;
 if(phone!==undefined&&(typeof phone!=="string"||phone.length>24))return null;
 if(enabled!==true)return {contactEnabled:false,contactPhone:""};
 const value=normalizeGuestContact(phone);
 return value?{contactEnabled:true,contactPhone:value}:null;
}
export function publicGuestContact(details?:{contactEnabled?:boolean;contactPhone?:string}):string|null{
 return details?.contactEnabled===true?normalizeGuestContact(details.contactPhone):null;
}
