import { parsePack } from '../matching';
import type { Offer, Provider } from '../types';

/** Fixed fake listings so the whole pipeline can run without any ONDC access (local dev, demos, tests). */
const CATALOGUE: [string, number, string][] = [
  ['Amul Taaza Toned Milk 1 L', 56, 'Kirana Corner'], ['Amul Taaza Toned Milk 1 L', 54, 'Model Colony Dairy'],
  ['Amul Butter 100 g', 58, 'Kirana Corner'], ['Aashirvaad Atta 5 kg', 245, 'Deccan Provisions'],
  ['India Gate Basmati Rice 5 kg', 480, 'Deccan Provisions'], ['Tata Tea Gold 500 g', 295, 'FC Road Mart'],
  ['Parle-G Biscuits 800 g', 80, 'FC Road Mart'], ['Maggi Noodles 280 g', 56, 'Kirana Corner'],
];
export const sampleProvider: Provider = {
  name: 'sample', async: false,
  async search() {
    return CATALOGUE.map(([name, price, seller]): Offer => ({ name, price, pack: parsePack(name), seller, inStock: true }));
  },
};
