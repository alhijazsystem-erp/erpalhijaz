import { NextResponse } from 'next/server';
import {
  clearAllProductionAllocationsDb,
  deleteBoronganRecordDb,
  deleteProductionAllocationDb,
  deleteProductionWorkstationDb,
  getProductionFloorDb,
  mergeAndSaveProductionFloorDb,
  upsertBoronganRecordDb,
  upsertProductionAllocationsDb,
  upsertProductionWorkstationDb,
} from '@/lib/dbClient';

export const dynamic = 'force-dynamic';

const NO_STORE_HEADERS = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
};

export async function GET() {
  try {
    const data = getProductionFloorDb();
    return NextResponse.json(
      { success: true, data },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API /production-floor GET] Error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal memuat data ruang produksi' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const action = String(body?.action || 'SYNC_MERGE').toUpperCase();

    let data;
    switch (action) {
      case 'SYNC_MERGE': {
        data = mergeAndSaveProductionFloorDb({
          workstations: Array.isArray(body?.workstations) ? body.workstations : [],
          deletedWorkstationIds: Array.isArray(body?.deletedWorkstationIds)
            ? body.deletedWorkstationIds
            : [],
          allocations: Array.isArray(body?.allocations) ? body.allocations : [],
          deletedAllocationIds: Array.isArray(body?.deletedAllocationIds)
            ? body.deletedAllocationIds
            : [],
          boronganRecords: Array.isArray(body?.boronganRecords)
            ? body.boronganRecords
            : [],
          deletedBoronganIds: Array.isArray(body?.deletedBoronganIds)
            ? body.deletedBoronganIds
            : [],
        });
        break;
      }

      case 'SAVE_WORKSTATION': {
        if (!body?.workstation || !body.workstation.id) {
          return NextResponse.json(
            { success: false, error: 'Payload workstation tidak valid' },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        data = upsertProductionWorkstationDb(body.workstation);
        break;
      }

      case 'DELETE_WORKSTATION': {
        const id = String(body?.id || '').trim();
        if (!id) {
          return NextResponse.json(
            { success: false, error: 'ID workstation wajib diisi' },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        data = deleteProductionWorkstationDb(id);
        break;
      }

      case 'SAVE_ALLOCATIONS': {
        const list = Array.isArray(body?.allocations)
          ? body.allocations
          : body?.allocation
            ? [body.allocation]
            : [];
        if (list.length === 0) {
          return NextResponse.json(
            { success: false, error: 'Payload alokasi SPK kosong' },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        data = upsertProductionAllocationsDb(list);
        break;
      }

      case 'DELETE_ALLOCATION': {
        const id = String(body?.id || '').trim();
        if (!id) {
          return NextResponse.json(
            { success: false, error: 'ID alokasi wajib diisi' },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        data = deleteProductionAllocationDb(id);
        break;
      }

      case 'CLEAR_ALLOCATIONS': {
        data = clearAllProductionAllocationsDb();
        break;
      }

      case 'SAVE_BORONGAN': {
        if (Array.isArray(body?.records) && body.records.length > 0) {
          data = mergeAndSaveProductionFloorDb({ boronganRecords: body.records });
        } else if (body?.record && body.record.id) {
          data = upsertBoronganRecordDb(body.record);
        } else {
          return NextResponse.json(
            { success: false, error: 'Payload borongan tidak valid' },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        break;
      }

      case 'DELETE_BORONGAN': {
        const id = String(body?.id || '').trim();
        if (!id) {
          return NextResponse.json(
            { success: false, error: 'ID borongan wajib diisi' },
            { status: 400, headers: NO_STORE_HEADERS }
          );
        }
        data = deleteBoronganRecordDb(id);
        break;
      }

      default:
        return NextResponse.json(
          { success: false, error: `Action tidak dikenal: ${action}` },
          { status: 400, headers: NO_STORE_HEADERS }
        );
    }

    return NextResponse.json(
      { success: true, data },
      { headers: NO_STORE_HEADERS }
    );
  } catch (error: any) {
    console.error('[API /production-floor POST] Error:', error);
    return NextResponse.json(
      { success: false, error: error?.message || 'Gagal menyimpan data ruang produksi' },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
