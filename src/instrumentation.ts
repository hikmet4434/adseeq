// Next.js açılış kancası: anlamsal arama arka plan işçisini başlatır.
// Açılışı asla bekletmez; EMBEDDING_API_KEY yoksa yalnızca bir log satırı yazar.
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  try {
    const { startSemanticWorker } = await import("./lib/semantic/worker");
    startSemanticWorker();
  } catch (error) {
    console.warn("[semantic] işçi başlatılamadı:", String((error as Error)?.message || error).slice(0, 200));
  }
}
