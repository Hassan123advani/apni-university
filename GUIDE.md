# Apni University guide (Roman Urdu)

## Apne computer par chalana

1. `START.bat` par double-click karein.
2. Pehli dafa packages aur database download honge, is mein kuch minute lagte hain. Baad mein seconds mein khulti hai.
3. Browser khud http://localhost:3000 khol dega.
4. Band karne ke liye kaali window mein `Ctrl+C` dabayein.

**Admin login:** email aur password `backend\.env` file mein hain (`ADMIN_EMAIL`, `ADMIN_PASSWORD`). Yeh file kisi ko na bhejein.

## Char tarah ke log

| Kaun | Kya kar sakta hai |
|---|---|
| Teacher | Apna channel, videos aur notes dalna, followers se chat, live sessions, monthly income dekhna |
| Learner | Notes, videos, quiz, labs, AI tutor, chat, senior se madad, sessions aur hackathons |
| Senior | Learner wala sab kuch, aur juniors ki requests accept karna aur live sessions rakhna |
| Admin | Sab kuch, aur content, log, reports, hackathons aur settings |

Koi bhi learner Profile mein "I want to mentor juniors" on karke senior ban sakta hai.

## Mentorship kaise chalti hai

1. Junior **Mentorship** mein topic likh kar request bhejta hai.
2. Tamam seniors ko foran notification jata hai.
3. Jo senior pehle accept kare aur waqt de, request us ki ho jati hai.
4. Dono ko meeting link mil jata hai aur private chat khul jati hai.
5. Session ke baad junior rating deta hai aur senior ko 15 points milte hain.

## Teacher channel aur income

1. Teacher account banayein, phir **My channel** se channel kholein.
2. **Add video** (YouTube link, ya 25 MB tak ka clip) aur **Add notes** se post karein. Har follower ko notification jata hai.
3. Admin > **Teachers and income** mein teacher ko **Verify** karta hai aur rate likhta hai, maslan 1000 active followers par kitne rupay.
4. Mahine ke aakhir mein admin **Make the list** dabata hai. Har verified teacher ki raqam tay ho jati hai.
5. Paise admin khud JazzCash, Easypaisa ya bank se bhejta hai, phir **Mark as paid** dabata hai. Website khud paise nahi bhejti.

Sirf "active" followers gine jate hain, yaani jinhon ne koi topic, quiz ya lab kiya ho. Is se nakli accounts se kamai nahi ho sakti.

## 3D video lessons

- Har topic (kul 95) ka apna animated 3D lesson hai, Urdu aur English awaaz ke sath. **Videos** ke page par sab ek jagah hain.
- Neeche likhi baat (captions) Roman Urdu mein aati hai. Zaban, raftaar aur captions video ke andar hi badle ja sakte hain.
- Video khatam hone par login wale student ka topic khud "Done" ho jata hai aur 5 points milte hain.
- **Share** button se kisi bhi topic ka link WhatsApp par bhejein, sath topic ki tasveer bhi jati hai.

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
| Google OAuth | "Continue with Google" login, aur Google Meet ke links | Settings page par steps likhe hain |
| Brevo | Email verification aur password reset | https://app.brevo.com/settings/keys/api |
| Judge0 | Zyada students ke liye tez compiler | https://rapidapi.com/judge0-official/api/judge0-ce |

Google ke baghair meeting Jitsi par hoti hai: host ko ek dafa Jitsi par login karna parta hai, ya woh **Change** daba kar apna Google Meet link laga sakta hai.

## Muft plan ki hadein

- Render 15 minute khali rehne par so jata hai. Agli visit par jaagne mein ek minute tak lag sakta hai. Us dauran bhi video lessons, notes aur search chalte hain; sirf login, quiz aur chat ko intezar karna parta hai.
- Atlas database 512 MB ka hai.
- Compiler muft public services par chalta hai. Ek waqt mein bohat log hon to thora intezar ho sakta hai.

## AI tutor ki key

Har user **AI tutor** ke page par apni free key jod sakta hai (Google AI Studio, Groq ya OpenRouter). Phir limit usi user ki kharch hoti hai, aap ki nahi. Aap ko koi AI key daalne ki zaroorat nahi.

## Quiz, exam aur progress

- **Quizzes:** hamare sawal, AI ke naye sawal, ya apni purani ghaltiyan.
- **Exams:** ghari chalti hai, poori screen par khulta hai. Tab badalne par warning, teesri warning par exam khud submit. Us dauran notes, chat, compiler aur AI tutor band.
- **My progress:** rozana ka graph, mazboot aur kamzor topics. "Practise my weak topics" se kamzor topics ka quiz banta hai.
