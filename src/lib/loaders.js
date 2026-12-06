import { dosenApi, krsApi, mahasiswaApi, mataKuliahApi, nilaiApi } from "@/lib/api";
import { enrichKrs } from "@/lib/format";

export const loadMaster = async () => {
  const [mhs, dosens, mks] = await Promise.all([mahasiswaApi.list(), dosenApi.list(), mataKuliahApi.list()]);
  return { mhs, dosens, mks };
};

export const loadKrsBundle = async () => {
  const [master, krsRaw] = await Promise.all([loadMaster(), krsApi.list()]);
  return { ...master, krs: enrichKrs(krsRaw, master) };
};

export const loadNilaiBundle = async () => {
  const [bundle, nilai] = await Promise.all([loadKrsBundle(), nilaiApi.list()]);
  return { ...bundle, nilai };
};
