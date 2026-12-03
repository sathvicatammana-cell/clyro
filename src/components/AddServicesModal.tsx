import React, { useState, useEffect } from 'react';
import { Search, CheckSquare, Square, X, Server, Database, Layers, Zap, HardDrive, Network, Globe, Check } from 'lucide-react';
import { AwsCatalogItem, UserSelectedService } from '../types';
import { api } from '../services/api';

interface AddServicesModalProps {
  isOpen: boolean;
  onClose: () => void;
  onServicesUpdated: () => void;
  catalog?: AwsCatalogItem[];
  currentSelected?: UserSelectedService[];
  selectedServices?: UserSelectedService[];
}

export const AddServicesModal: React.FC<AddServicesModalProps> = ({
  isOpen,
  onClose,
  onServicesUpdated,
  catalog = [],
  currentSelected,
  selectedServices,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeSelected = currentSelected || selectedServices || [];

  useEffect(() => {
    if (isOpen) {
      setSelectedIds((activeSelected || []).map((s) => s.service_id));
      setError(null);
      setSearchTerm('');
    }
  }, [isOpen, currentSelected, selectedServices]);

  if (!isOpen) return null;

  const toggleSelect = (serviceId: string) => {
    if (selectedIds.includes(serviceId)) {
      setSelectedIds(selectedIds.filter((id) => id !== serviceId));
    } else {
      setSelectedIds([...selectedIds, serviceId]);
    }
  };

  const selectAll = () => {
    setSelectedIds((catalog || []).map((c) => c.id));
  };

  const clearAll = () => {
    setSelectedIds([]);
  };

  const handleFinish = async () => {
    try {
      setSaving(true);
      setError(null);
      await api.saveSelectedServices(selectedIds);
      onServicesUpdated();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save services');
    } finally {
      setSaving(false);
    }
  };

  const filteredServices = catalog.filter(
    (item) =>
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getIcon = (code: string) => {
    switch (code) {
      case 'EC2':
      case 'ECS':
      case 'EKS':
        return <Server className="w-5 h-5 text-amber-500" />;
      case 'S3':
        return <HardDrive className="w-5 h-5 text-emerald-500" />;
      case 'RDS':
      case 'DynamoDB':
        return <Database className="w-5 h-5 text-blue-500" />;
      case 'Lambda':
        return <Zap className="w-5 h-5 text-orange-500" />;
      case 'CloudFront':
      case 'API Gateway':
        return <Globe className="w-5 h-5 text-purple-500" />;
      default:
        return <Layers className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
      id="add-services-modal-backdrop"
    >
      <div
        className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150"
        id="add-services-modal-content"
      >
        {/* Modal Header */}
        <div className="bg-[#131921] text-white px-6 py-4 flex items-center justify-between border-b border-slate-800">
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight" id="add-services-modal-title">
              Add AWS Services
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select the cloud services you want CLYRO to monitor for cost fluctuations and anomalies.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition-colors"
            id="close-add-services-modal-btn"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar and Batch Selection */}
        <div className="p-5 border-b border-slate-100 bg-slate-50/70">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              id="search-aws-services-input"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search AWS services..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#ff9900] focus:border-transparent transition-all shadow-xs"
            />
          </div>

          <div className="flex items-center justify-between mt-3 text-xs text-slate-600">
            <div>
              <span className="font-semibold text-slate-800">{selectedIds.length}</span> of{' '}
              <span className="font-semibold text-slate-800">{catalog.length}</span> services selected
            </div>
            <div className="space-x-3">
              <button
                type="button"
                onClick={selectAll}
                className="text-[#ff9900] hover:text-[#d97f00] font-semibold hover:underline"
              >
                Select All
              </button>
              <span className="text-slate-300">|</span>
              <button
                type="button"
                onClick={clearAll}
                className="text-slate-500 hover:text-slate-700 font-medium hover:underline"
              >
                Clear Selection
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="mx-6 mt-3 p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-lg">
            {error}
          </div>
        )}

        {/* Service Cards / List */}
        <div className="p-5 overflow-y-auto space-y-2.5 flex-1 max-h-[50vh]" id="aws-services-list">
          {filteredServices.length === 0 ? (
            <div className="text-center py-10 text-slate-500 text-sm">
              No AWS services found matching &ldquo;{searchTerm}&rdquo;
            </div>
          ) : (
            filteredServices.map((service) => {
              const isSelected = selectedIds.includes(service.id);
              return (
                <div
                  key={service.id}
                  id={`service-card-${service.id}`}
                  onClick={() => toggleSelect(service.id)}
                  className={`p-3.5 rounded-lg border transition-all cursor-pointer flex items-start space-x-3.5 ${
                    isSelected
                      ? 'bg-amber-50/50 border-[#ff9900] shadow-xs'
                      : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/60'
                  }`}
                >
                  <button
                    type="button"
                    className="mt-0.5 text-slate-700 focus:outline-none shrink-0"
                    aria-label={`Toggle ${service.name}`}
                  >
                    {isSelected ? (
                      <CheckSquare className="w-5 h-5 text-[#ff9900] fill-[#ff9900]/20" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400" />
                    )}
                  </button>

                  <div className="p-2 bg-slate-100 rounded-md shrink-0">
                    {getIcon(service.code)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-bold text-slate-900 tracking-tight">
                        {service.name}
                      </h4>
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                        {service.code}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {service.category}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Modal Footer with Finish button */}
        <div className="bg-slate-50 px-6 py-4 border-t border-slate-200 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            id="finish-services-selection-btn"
            onClick={handleFinish}
            disabled={saving}
            className="px-6 py-2 text-sm font-bold rounded-lg bg-[#ff9900] hover:bg-[#e68a00] text-slate-950 transition-all shadow-sm flex items-center space-x-2 disabled:opacity-50"
          >
            {saving ? (
              <span>Saving...</span>
            ) : (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Finish</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
