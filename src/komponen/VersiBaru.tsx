import { useKeadaan } from '../data/gudang.ts';

export function VersiBaru() {
  const { versiBaru } = useKeadaan();
  return (
    <div role="status" className="versi-baru" hidden={!versiBaru}>
      {versiBaru && <><p>Versi baru tersedia</p><button type="button" className="tombol tombol-kecil" onClick={versiBaru}>Muat ulang</button></>}
    </div>
  );
}
