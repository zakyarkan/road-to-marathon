/** localStorage bisa penuh atau dimatikan. Yang disimpan di sini hanya kemudahan, jadi kegagalannya tidak boleh menghentikan aplikasi. */
export function ingat(kunci: string, nilai: string) { try { localStorage.setItem(kunci, nilai); } catch { /* Lanjut tanpa ingatan. */ } }
export function ingatan(kunci: string): string | null { try { return localStorage.getItem(kunci); } catch { return null; } }
export function lupakan(kunci: string) { try { localStorage.removeItem(kunci); } catch { /* Memang tidak ada. */ } }
