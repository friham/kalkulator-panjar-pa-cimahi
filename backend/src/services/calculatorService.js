import { queryAll, queryOne, execute } from '../db/database.js';

export function calculatePanjar({
  caseTypeId,
  registrationMode = 'reguler',
  pWilayahId,
  tWilayahId = null,
  extraTCount = 0,
  saveLog = true
}) {
  const caseType = queryOne('SELECT * FROM case_types WHERE id = ? AND is_active = 1', [Number(caseTypeId)]);
  if (!caseType) {
    throw new Error('Jenis perkara tidak ditemukan.');
  }

  const pWilayah = queryOne(
    `SELECT w.*, r.zone_code, r.zone_name, r.tarif_panggilan
     FROM wilayah_kelurahan w
     JOIN radius_zones r ON w.radius_zone_id = r.id
     WHERE w.id = ?`,
    [Number(pWilayahId)]
  );
  if (!pWilayah) {
    throw new Error('Wilayah Penggugat/Pemohon tidak valid.');
  }

  let tWilayah = null;
  if (caseType.category === 'gugatan') {
    if (!tWilayahId) {
      throw new Error('Wilayah Tergugat/Termohon wajib dipilih untuk perkara gugatan.');
    }
    tWilayah = queryOne(
      `SELECT w.*, r.zone_code, r.zone_name, r.tarif_panggilan
       FROM wilayah_kelurahan w
       JOIN radius_zones r ON w.radius_zone_id = r.id
       WHERE w.id = ?`,
      [Number(tWilayahId)]
    );
    if (!tWilayah) {
      throw new Error('Wilayah Tergugat/Termohon tidak valid.');
    }
  }

  const compRows = queryAll('SELECT * FROM cost_components WHERE is_active = 1');
  const compMap = {};
  for (const row of compRows) {
    compMap[row.code] = row;
  }

  const pendaftaran = compMap.PENDAFTARAN?.amount ?? 30000;
  const prosesAtk = compMap.PROSES?.amount ?? 75000;
  const pnbpPanggilUnit = compMap.PNBP_PANGGILAN?.amount ?? 10000;
  const pnbpPbtUnit = compMap.PNBP_PBT?.amount ?? 10000;
  const redaksi = compMap.REDAKSI?.amount ?? 10000;
  const meterai = compMap.METERAI?.amount ?? 10000;

  const isEcourts = registrationMode === 'ecourt';
  const extraT = Math.max(0, Math.min(10, Number(extraTCount) || 0));
  const totalTParties = caseType.category === 'gugatan' ? 1 + extraT : 0;

  const breakdown = [];

  breakdown.push({
    code: 'PENDAFTARAN',
    label: compMap.PENDAFTARAN?.name || 'Biaya Pendaftaran (PNBP)',
    detail: '1 perkara',
    unitPrice: pendaftaran,
    quantity: 1,
    subtotal: pendaftaran
  });

  breakdown.push({
    code: 'PROSES',
    label: compMap.PROSES?.name || 'Biaya Proses / ATK Perkara',
    detail: 'Administrasi persidangan',
    unitPrice: prosesAtk,
    quantity: 1,
    subtotal: prosesAtk
  });

  // Panggilan Penggugat/Pemohon
  const pCalls = isEcourts ? 0 : caseType.default_p_calls;
  const pCallSubtotal = pCalls * pWilayah.tarif_panggilan;
  breakdown.push({
    code: 'PANGGILAN_P',
    label: caseType.category === 'gugatan' ? 'Biaya Panggilan Penggugat' : 'Biaya Panggilan Pemohon',
    detail: isEcourts
      ? `e-Court (Domisili Elektronik — Rp 0) • ${pWilayah.kelurahan}`
      : `${pCalls}x panggilan × ${pWilayah.zone_name} (${pWilayah.kelurahan})`,
    unitPrice: isEcourts ? 0 : pWilayah.tarif_panggilan,
    quantity: isEcourts ? 0 : pCalls,
    subtotal: pCallSubtotal
  });

  // Panggilan Tergugat/Termohon
  if (caseType.category === 'gugatan' && tWilayah) {
    const tCallsPerParty = caseType.default_t_calls;
    const totalTCalls = tCallsPerParty * totalTParties;
    const tCallSubtotal = totalTCalls * tWilayah.tarif_panggilan;
    breakdown.push({
      code: 'PANGGILAN_T',
      label: 'Biaya Panggilan Tergugat / Termohon',
      detail: `${totalTCalls}x panggilan (${tCallsPerParty}x × ${totalTParties} pihak) • ${tWilayah.zone_name} (${tWilayah.kelurahan})`,
      unitPrice: tWilayah.tarif_panggilan,
      quantity: totalTCalls,
      subtotal: tCallSubtotal
    });

    // Ikrar Talak (khusus Cerai Talak)
    if (caseType.has_ikrar) {
      const ikrarP = isEcourts ? 0 : pWilayah.tarif_panggilan;
      const ikrarT = tWilayah.tarif_panggilan * totalTParties;
      breakdown.push({
        code: 'IKRAR_TALAK',
        label: 'Biaya Panggilan Sidang Ikrar Talak',
        detail: isEcourts
          ? `Pemohon elektronik (Rp 0) + ${totalTParties}x Termohon (${tWilayah.zone_name})`
          : `1x Pemohon (${pWilayah.zone_name}) + ${totalTParties}x Termohon (${tWilayah.zone_name})`,
        unitPrice: ikrarP + ikrarT,
        quantity: 1,
        subtotal: ikrarP + ikrarT
      });
    }

    // PNBP Panggilan Pertama
    const pnbpPanggilParties = isEcourts ? totalTParties : 1 + totalTParties;
    breakdown.push({
      code: 'PNBP_PANGGILAN',
      label: compMap.PNBP_PANGGILAN?.name || 'PNBP Relaas Panggilan Pertama',
      detail: `${pnbpPanggilParties} pihak`,
      unitPrice: pnbpPanggilUnit,
      quantity: pnbpPanggilParties,
      subtotal: pnbpPanggilUnit * pnbpPanggilParties
    });

    // Pemberitahuan Isi Putusan (PBT)
    if (caseType.has_pbt) {
      const pbtCount = totalTParties;
      const pbtAmount = pbtCount * tWilayah.tarif_panggilan;
      breakdown.push({
        code: 'PBT',
        label: 'Biaya Pemberitahuan Isi Putusan (PBT)',
        detail: `${pbtCount} pihak × ${tWilayah.zone_name}`,
        unitPrice: tWilayah.tarif_panggilan,
        quantity: pbtCount,
        subtotal: pbtAmount
      });

      breakdown.push({
        code: 'PNBP_PBT',
        label: compMap.PNBP_PBT?.name || 'PNBP Pemberitahuan Isi Putusan',
        detail: `${pbtCount} pihak`,
        unitPrice: pnbpPbtUnit,
        quantity: pbtCount,
        subtotal: pnbpPbtUnit * pbtCount
      });
    }
  } else {
    // Permohonan: PNBP panggilan pertama (1 pihak jika reguler)
    if (!isEcourts) {
      breakdown.push({
        code: 'PNBP_PANGGILAN',
        label: compMap.PNBP_PANGGILAN?.name || 'PNBP Relaas Panggilan Pertama',
        detail: '1 pihak Pemohon',
        unitPrice: pnbpPanggilUnit,
        quantity: 1,
        subtotal: pnbpPanggilUnit
      });
    }
  }

  breakdown.push({
    code: 'REDAKSI',
    label: compMap.REDAKSI?.name || 'Biaya Redaksi',
    detail: '1 produk putusan/penetapan',
    unitPrice: redaksi,
    quantity: 1,
    subtotal: redaksi
  });

  breakdown.push({
    code: 'METERAI',
    label: compMap.METERAI?.name || 'Biaya Meterai',
    detail: '1 lembar meterai',
    unitPrice: meterai,
    quantity: 1,
    subtotal: meterai
  });

  const totalAmount = breakdown.reduce((sum, item) => sum + item.subtotal, 0);

  const result = {
    caseType: {
      id: caseType.id,
      slug: caseType.slug,
      name: caseType.name,
      category: caseType.category
    },
    registrationMode,
    pWilayah: {
      id: pWilayah.id,
      kecamatan: pWilayah.kecamatan,
      kelurahan: pWilayah.kelurahan,
      zoneCode: pWilayah.zone_code,
      zoneName: pWilayah.zone_name,
      tarifPanggilan: pWilayah.tarif_panggilan
    },
    tWilayah: tWilayah
      ? {
          id: tWilayah.id,
          kecamatan: tWilayah.kecamatan,
          kelurahan: tWilayah.kelurahan,
          zoneCode: tWilayah.zone_code,
          zoneName: tWilayah.zone_name,
          tarifPanggilan: tWilayah.tarif_panggilan
        }
      : null,
    extraTCount: extraT,
    breakdown,
    totalAmount,
    calculatedAt: new Date().toISOString()
  };

  if (saveLog) {
    execute(
      `INSERT INTO calculation_logs
       (case_type_id, registration_mode, p_wilayah_id, t_wilayah_id, extra_t_count, total_amount, breakdown_json)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        caseType.id,
        registrationMode,
        pWilayah.id,
        tWilayah ? tWilayah.id : null,
        extraT,
        totalAmount,
        JSON.stringify(breakdown)
      ]
    );
  }

  return result;
}
