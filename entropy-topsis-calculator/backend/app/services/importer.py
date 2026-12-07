"""Impor data CSV / Excel menjadi bentuk yang dipakai formulir frontend.

Format berkas yang didukung:
  Baris 1  : sel pertama bebas (mis. 'Alternatif'), sel berikutnya = nama kriteria
  Baris 2  : (opsional) sel pertama 'Jenis'/'Tipe'/'Type', sel berikutnya = Benefit atau Cost
  Baris lain: sel pertama = nama alternatif, sel berikutnya = nilai numerik
Sel nilai yang kosong diteruskan sebagai null agar pengguna melengkapinya di formulir.
"""
from __future__ import annotations

import csv
import io
import math
from pathlib import PurePath

import pandas as pd

from app.errors import CalculationError

TYPE_ROW_LABELS = {"jenis", "tipe", "type", "jenis kriteria", "tipe kriteria"}
SUPPORTED = {".csv", ".xlsx", ".xlsm"}


def _read_raw(content: bytes, filename: str) -> pd.DataFrame:
    ext = PurePath(filename or "").suffix.lower()
    if ext not in SUPPORTED:
        raise CalculationError("UNSUPPORTED_FILE", f"Format berkas '{ext or 'tanpa ekstensi'}' tidak didukung. Gunakan .csv atau .xlsx.")
    try:
        if ext == ".csv":
            text = None
            for enc in ("utf-8-sig", "cp1252"):
                try:
                    text = content.decode(enc)
                    break
                except UnicodeDecodeError:
                    continue
            if text is None:
                raise ValueError("encoding tidak dikenali")
            try:
                sep = csv.Sniffer().sniff(text[:4096], delimiters=",;\t|").delimiter
            except csv.Error:
                sep = ","
            return pd.read_csv(io.StringIO(text), header=None, dtype=str, sep=sep, keep_default_na=False)
        return pd.read_excel(io.BytesIO(content), header=None, dtype=str, keep_default_na=False, engine="openpyxl")
    except CalculationError:
        raise
    except Exception as exc:
        raise CalculationError("IMPORT_FAILED", f"Berkas tidak dapat dibaca: {exc}") from exc


def _to_number(raw: str, row: int, col: int) -> float | None:
    s = (raw or "").strip()
    if s == "" or s.lower() == "nan":
        return None
    if "," in s and "." not in s:
        s = s.replace(",", ".")  # desimal gaya Indonesia
    try:
        v = float(s)
    except ValueError:
        raise CalculationError(
            "IMPORT_INVALID_VALUE", f"Nilai '{raw}' pada baris {row + 1}, kolom {col + 1} bukan angka.", {"row": row, "col": col}
        ) from None
    if not math.isfinite(v):
        raise CalculationError("IMPORT_INVALID_VALUE", f"Nilai pada baris {row + 1}, kolom {col + 1} tidak berhingga.", {"row": row, "col": col})
    return v


def parse_table(content: bytes, filename: str) -> dict:
    df = _read_raw(content, filename)
    df = df.map(lambda v: str(v).strip() if v is not None else "")
    df = df.loc[~(df == "").all(axis=1), ~(df == "").all(axis=0)].reset_index(drop=True)
    if df.shape[0] < 2 or df.shape[1] < 2:
        raise CalculationError("IMPORT_EMPTY", "Berkas harus memuat minimal satu baris header kriteria, satu alternatif, dan satu kolom nilai.")

    warnings: list[str] = []
    criteria_names = [c for c in df.iloc[0, 1:].tolist()]
    if any(not c for c in criteria_names):
        raise CalculationError("IMPORT_INVALID_HEADER", "Semua kolom kriteria pada baris pertama harus memiliki nama.")

    start = 1
    types: list[str]
    first = df.iloc[1, 0].strip().lower()
    if first in TYPE_ROW_LABELS:
        types = []
        for j, v in enumerate(df.iloc[1, 1:].tolist()):
            t = v.strip().lower()
            if t in ("benefit", "b", "max", "maks"):
                types.append("benefit")
            elif t in ("cost", "c", "min"):
                types.append("cost")
            else:
                raise CalculationError(
                    "IMPORT_INVALID_TYPE", f"Jenis kriteria '{v}' pada kolom {j + 2} tidak dikenal. Gunakan Benefit atau Cost.", {"col": j + 1}
                )
        start = 2
    else:
        types = ["benefit"] * len(criteria_names)
        warnings.append("Baris jenis kriteria tidak ditemukan; semua kriteria diset Benefit. Periksa dan ubah bila perlu.")

    body = df.iloc[start:]
    if body.empty:
        raise CalculationError("IMPORT_EMPTY", "Tidak ada baris alternatif pada berkas.")
    alternatives = [a for a in body.iloc[:, 0].tolist()]
    if any(not a for a in alternatives):
        raise CalculationError("IMPORT_INVALID_HEADER", "Setiap baris data harus memiliki nama alternatif pada kolom pertama.")

    matrix = [[_to_number(v, start + i, 1 + j) for j, v in enumerate(row[1:])] for i, row in enumerate(body.values.tolist())]

    name = PurePath(filename).stem or "Dataset Impor"
    return {
        "dataset_name": name,
        "alternatives": alternatives,
        "criteria": [{"name": n, "type": t} for n, t in zip(criteria_names, types)],
        "matrix": matrix,
        "warnings": warnings,
    }
