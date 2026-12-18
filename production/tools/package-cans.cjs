const sharp=require("sharp");
(async()=>{for(const s of ["cherry","yuzu","lime","orange","grape","berry"])await sharp("../can-"+s+".png").webp({quality:93}).toFile("media/pop-fizz/can-"+s+".webp")})();
