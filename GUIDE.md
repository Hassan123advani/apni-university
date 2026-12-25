# CampusSaathi guide (Roman Urdu)

## Apne computer par chalana

1. `START.bat` par double-click karein.
2. Pehli dafa packages aur database download honge, is mein kuch minute lagte hain. Baad mein seconds mein khulti hai.
3. Browser khud http://localhost:3000 khol dega.
4. Band karne ke liye kaali window mein `Ctrl+C` dabayein.

**Admin login:** email aur password `backend\.env` file mein hain (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Yeh file kisi ko na bhejein.

## Teen tarah ke log

| Kaun | Kya kar sakta hai |
|---|---|
| Student | Notes, videos, quiz, labs, AI tutor, chat, senior se madad, sessions aur hackathons |
| Senior | Student wala sab kuch, aur juniors ki requests accept karna aur live sessions rakhna |
| Admin | Sab kuch, aur content, log, reports, hackathons aur settings |

Koi bhi student Profile mein "I want to mentor juniors" on karke senior ban sakta hai.

## Mentorship kaise chalti hai

1. Junior **Mentorship** mein topic likh kar request bhejta hai.
2. Tamam seniors ko foran notification jata hai.
3. Jo senior pehle accept kare aur waqt de, request us ki ho jati hai.
4. Dono ko meeting link mil jata hai aur private chat khul jati hai.
5. Session ke baad junior rating deta hai aur senior ko 15 points milte hain.

## Admin ke kaam

- **Topic badalna:** Admin > Subjects and content > subject aur topic chunein > likhein > Save topic.
- **Video lagana:** wahin neeche YouTube link paste karein. Apni video YouTube par "Unlisted" upload karein, taake database na bhare.
- **Hackathon:** Hackathons page > New hackathon. Deadline ke baad wahin har team ko score dein, phir Publish results.
- **Buri baat ki report:** Admin > Overview.
- **Kisi ka password bhool jana:** Admin > People > New password.

## Muft keys (zaroori nahi)

Website in ke baghair bhi chalti hai. Key milne par Admin > Settings mein paste karein:

| Key | Kya milega | Kahan se |
|---|---|---|
| Gemini | Asli AI tutor, English aur Roman Urdu mein | https://aistudio.google.com/apikey |
| Google OAuth | Google Meet ke links | Settings page par steps likhe hain |
| Brevo | Email verification aur password reset | https://app.brevo.com/settings/keys/api |
| Judge0 | Zyada students ke liye tez compiler | https://rapidapi.com/judge0-official/api/judge0-ce |

Google ke baghair meeting Jitsi par hoti hai: host ko ek dafa Jitsi par login karna parta hai, ya woh **Change** daba kar apna Google Meet link laga sakta hai.

## Muft plan ki hadein

- Render 15 minute khali rehne par so jata hai. Agli visit par jaagne mein ek minute tak lag sakta hai.
- Atlas database 512 MB ka hai.
- Compiler muft public services par chalta hai. Ek waqt mein bohat log hon to thora intezar ho sakta hai.
