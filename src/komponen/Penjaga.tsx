import { Component, type ReactNode } from 'react';

/** Kalau satu layar gagal digambar atau berkasnya gagal dimuat, yang lain tetap bisa dipakai. Begitu `tempat` berganti, dicoba lagi. Bukan lewat `key`, karena itu memasang ulang halaman setiap kali lembar dibuka. */
export class Penjaga extends Component<{ children: ReactNode; tempat?: string; utuh?: boolean }, { gagal: boolean }> {
  override state = { gagal: false };
  static getDerivedStateFromError() { return { gagal: true }; }
  override componentDidUpdate(lalu: { tempat?: string }) { if (this.state.gagal && lalu.tempat !== this.props.tempat) this.setState({ gagal: false }); }
  override render() {
    if (!this.state.gagal) return this.props.children;
    const isi = (
      <>
        <h1 className="judul-halaman" tabIndex={-1}>Halaman ini gagal dibuka</h1>
        <p className="redup">Catatanmu aman. Muat ulang untuk mencoba lagi. Kalau sedang offline, buka halaman lain dulu.</p>
        <button type="button" className="tombol" onClick={() => location.reload()}>Muat ulang</button>
      </>
    );
    return this.props.utuh ? <main className="pintu">{isi}</main> : <div className="tumpuk" role="alert">{isi}</div>;
  }
}
