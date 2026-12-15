'use client';

import React from 'react';
import { X, Layers } from 'lucide-react';
import { MockOrder } from '@/lib/mockData';
import { UserRole, WorkflowStage, ProductionPhotoProof } from '@/lib/types';
import { WorkshopTimelineView } from './WorkshopTimelineView';

interface WorkshopTimelineModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: MockOrder | null;
  allOrders?: MockOrder[];
  currentRole: UserRole;
  onSelectOrder?: (order: MockOrder) => void;
  onAdvanceRelay?: (
    orderId: string, 
    nextStage: WorkflowStage, 
    notice: string, 
    photos?: ProductionPhotoProof[],
    additionalUpdates?: Partial<MockOrder>
  ) => void;
  onViewSpk?: (order: MockOrder) => void;
  onViewInvoice?: (order: MockOrder) => void;
  onOpenDelayModal?: (order: MockOrder) => void;
  onOpenProofModal?: (order: MockOrder, stage: WorkflowStage) => void;
}

export const WorkshopTimelineModal: React.FC<WorkshopTimelineModalProps> = ({
  isOpen,
  onClose,
  order,
  allOrders = [],
  currentRole,
  onSelectOrder,
  onAdvanceRelay,
  onViewSpk,
  onViewInvoice,
  onOpenDelayModal,
  onOpenProofModal,
}) => {
  if (!isOpen || !order) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[94vh] flex flex-col rounded-3xl bg-slate-900 border border-slate-800 shadow-2xl overflow-hidden my-auto">
        {/* Modal Top Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-950/80 border-b border-slate-800 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-xl bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
              <Layers className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white flex items-center gap-2">
                <span>Rantai Estafet Produksi Workshop</span>
                <span className="text-[10px] bg-indigo-600/60 text-indigo-200 px-2 py-0.5 rounded-full font-mono">
                  {order.spkNumber}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                10 Milestone Alur Workshop & Foto Bukti Fisik Terverifikasi
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Body Scrollable */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          <WorkshopTimelineView
            order={order}
            allOrders={allOrders}
            currentRole={currentRole}
            onSelectOrder={onSelectOrder}
            onAdvanceRelay={onAdvanceRelay}
            onViewSpk={onViewSpk}
            onViewInvoice={onViewInvoice}
            onOpenDelayModal={onOpenDelayModal}
            onOpenProofModal={onOpenProofModal}
          />
        </div>
      </div>
    </div>
  );
};
