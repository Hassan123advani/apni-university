export type Role = "student" | "senior" | "teacher" | "admin";
export type User = { id: string; name: string; role: Role; level: "school" | "college" | "university"; university: string; semester: number; grade: number | null; board: string | null; family: string | null; group: string | null; bio: string; skills: string; points: number; streak: number; mentor: boolean };
export type Me = User & { email: string; hasPassword: boolean };
export type Config = { emailVerification: boolean; domains: string; ai: boolean; googleLogin: boolean; googleMeet: boolean; reader?: boolean };
export type Subject = { _id: string; name: string; code: string; semester: number; level?: string; track?: string; family?: string; grade?: number; key?: string; credits: string; description: string; topics: number; done: number };
export type Video = { _id: string; topicId: string; subjectId: string; title: string; channel?: string; kind: "youtube" | "file" | "playlist"; ref: string; cover?: string; topicTitle?: string };
export type TopicRow = { _id: string; title: string; number?: number | null; marks?: string | null; notes?: boolean; questions: number; videos: number; done: boolean };
export type Topic = { _id: string; subjectId: string; title: string; track?: string; number?: number | null; marks?: string | null; parts?: string[]; notes: string; questions: { q: string; a: string }[] };
export type SubjectData = { subject: Subject; topics: TopicRow[]; labs: LabRow[] };
export type TopicData = { topic: Topic; subject: Subject; videos: Video[]; mcqs: number; posts: Post[]; done: boolean; siblings: { _id: string; title: string; done: boolean }[] };
export type LabRow = { _id: string; title: string; subjectId: string; difficulty: "easy" | "medium" | "hard"; sql?: boolean; solved: boolean };
export type Meeting = { _id: string; kind: "mentor" | "public"; title: string; description: string; hostId: string; hostName: string; startsAt: string; minutes: number; capacity: number; count: number; registered: boolean; host: boolean; link: string | null; status: string };
export type HelpRequest = { _id: string; juniorId: string; juniorName: string; semester: number; study?: string; topic: string; description: string; subject: string | null; status: "pending" | "accepted" | "done" | "cancelled"; seniorName?: string; roomId?: string; rating?: number; createdAt: string; meeting?: Meeting | null };
export type Submission = { title: string; description: string; repo: string; demo: string; at: string; by: string };
export type Team = { id: string; name: string; members: string[]; submitted: boolean; submission?: Submission; average?: number | null; rank?: number; scores?: { judgeId: string; judge: string; score: number; comment: string }[]; code?: string };
export type Hackathon = { _id: string; title: string; description: string; rules: string; prize: string; startsAt: string; endsAt: string; maxTeam: number; phase: "upcoming" | "live" | "judging" | "results"; teams?: number };
export type Message = { _id: string; roomId: string; userId: string; name: string; role: Role; type: "text" | "image" | "voice"; text: string; fileId?: string; deleted?: boolean; createdAt: string };
export type Room = { id: string; type: "group" | "dm" | "channel"; textOnly?: boolean; name: string; last?: string; lastAt: string };
export type Notice = { _id: string; text: string; href: string; read: boolean; createdAt: string };
export type RunResult = { ok: boolean; stdout: string; stderr: string; stage: "compile" | "run" };
export type Channel = { id: string; name: string; about: string; subjects: string[]; teacher: string; university: string; verified: boolean; followers: number; posts: number; views?: number; seconds?: number; following?: boolean };
export type Post = { _id: string; channelId: string; type: "video" | "note"; title: string; topicId: string | null; topicTitle: string | null; subjectId: string | null; body?: string; kind?: "youtube" | "file"; ref?: string; createdAt: string; views?: number; seconds?: number; learners?: number; channel?: { id: string; name: string; verified: boolean } };
/** An official textbook. We only keep its name and the link of the board. `drive` is the board's own public file on Google Drive. */
export type Book = { id: string; family: string; grades: number[]; title: string; medium: string; kind: string; old?: boolean; subject: string; url: string; year?: string; drive?: string; mb?: number; file?: string }; // `file`: the name that the board gives to the PDF
/** Without an `id` a paper opens only on the site of its board. With a `size` it opens in our own reader. */
export type Paper = { family: string; grades: number[]; key: string | null; kind: string; title: string; url: string; year?: number; id?: string; size?: number };
