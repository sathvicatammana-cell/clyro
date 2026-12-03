import React, { useState, useMemo } from 'react';
import { Tag, Database, Layers, ArrowUpDown, Search, Award, HelpCircle, ArrowRight } from 'lucide-react';
import { AwsAccountType, CostRecord } from '../types';
import { computeTagServiceAnalysis } from '../services/analyticsEngine';
import { getCachedCostRecords, getDatasetMetadata } from '../services/datasetService';

interface TagServiceAnalysisProps {
  account?: AwsAccountType;
  accountRatio?: number;
  costRecords?: CostRecord[];
}

export const TagServiceAnalysis: React.FC<TagServiceAnalysisProps> = ({
  account = 'all',
  accountRatio = 1.0,
  costRecords: propCostRecords,
}) => {
  const [selectedTagKey, setSelectedTagKey] = useState<string>('team');
  const [analysisMode, setAnalysisMode] = useState<'tag_to_service' | 'service_to_tag'>('tag_to_service');
  const [highlightService, setHighlightService] = useState<string>('Compute');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const records = useMemo(() => {
    if (propCostRecords && propCostRecords.length > 0) return propCostRecords;
    return getCachedCostRecords();
  }, [propCostRecords]);

  const meta = useMemo(() => getDatasetMetadata(records), [records]);

  // Compute breakdowns directly from dataset records
  const { tagToServices, serviceToTags } = useMemo(() => {
    return computeTagServiceAnalysis(records, selectedTagKey);
  }, [records, selectedTagKey]);

  // Filtered rows for Tag -> Service view
  const filteredTagRecords = useMemo(() => {
    return tagToServices
      .filter((r) => r.tagName.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => b.total - a.total);
  }, [tagToServices, searchQuery]);

  // Filtered rows for Service -> Tag view
  const filteredServiceRecords = useMemo(() => {
    return serviceToTags
      .filter((r) => r.service.toLowerCase().includes(searchQuery.toLowerCase()))
      .sort((a, b) => b.total - a.total);
  }, [serviceToTags, searchQuery]);

  // Find which tag uses highlightService the most
  const topTagForService = useMemo(() => {
    let topTag = 'None';
    let topSpend = 0;
    tagToServices.forEach((t) => {
      const svcSpend = t.services[highlightService] || 0;
      if (svcSpend > topSpend) {
        topSpend = svcSpend;
        topTag = t.tagName;
      }
    });

    return {
      tagName: topTag,
      serviceName: highlightService,
      amount: topSpend,
    };
  }, [tagToServices, highlightService]);

  const availableTagKeys = (meta?.tagKeys && meta.tagKeys.length > 0) ? meta.tagKeys : ['team', 'project', 'env', 'bu', 'department'];

  return (
    <section className="bg-white border border-slate-200 rounded-lg p-6 shadow-xs space-y-6" id="tag-service-analysis-section">
      {/* Header & Tag Dimension Selector */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <div className="flex items-center space-x-2">
            <Tag className="w-5 h-5 text-[#FF9900]" />
            <h2 className="text-lg font-bold text-slate-900 tracking-tight uppercase">
              Tag &amp; Service Analysis
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-dimensional cost analysis: explore service usage by tag or tag distribution by service
          </p>
        </div>

        {/* View mode toggle & Tag Category Selector */}
        <div className="flex flex-wrap items-center gap-2">
          {/* View toggle */}
          <div className="flex items-center bg-slate-100 p-0.5 rounded-md border border-slate-200 text-xs">
            <button
              onClick={() => setAnalysisMode('tag_to_service')}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer transition-colors ${
                analysisMode === 'tag_to_service'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tag → Services
            </button>
            <button
              onClick={() => setAnalysisMode('service_to_tag')}
              className={`px-2.5 py-1 rounded font-bold cursor-pointer transition-colors ${
                analysisMode === 'service_to_tag'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Service → Tags
            </button>
          </div>

          {/* Tag Dimension Buttons */}
          <div className="flex flex-wrap items-center gap-1">
            {availableTagKeys.map((key) => (
              <button
                key={key}
                onClick={() => setSelectedTagKey(key)}
                className={`px-2.5 py-1 text-xs font-bold rounded-md uppercase cursor-pointer transition-colors ${
                  selectedTagKey.toLowerCase() === key.toLowerCase()
                    ? 'bg-slate-900 text-[#FF9900] shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {key}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Interactive Answer Card: "Which tag uses [Service] the most?" */}
      <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start space-x-3">
          <div className="w-9 h-9 rounded-md bg-[#FF9900]/15 flex items-center justify-center text-[#FF9900] shrink-0 mt-0.5">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold uppercase text-slate-500">Service Inspector:</span>
              <span className="text-sm font-bold text-slate-900">
                Which tag uses{' '}
                <select
                  value={highlightService}
                  onChange={(e) => setHighlightService(e.target.value)}
                  className="bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-bold text-[#FF9900] mx-1 focus:ring-1 focus:ring-[#FF9900] cursor-pointer"
                >
                  <option value="Compute">Compute</option>
                  <option value="Database">Database</option>
                  <option value="Storage">Storage</option>
                  <option value="Networking">Networking</option>
                  <option value="Analytics">Analytics</option>
                  <option value="Serverless">Serverless</option>
                  <option value="Container">Container</option>
                </select>
                the most?
              </span>
            </div>

            {(topTagForService.amount || 0) > 0 ? (
              <p className="text-xs text-slate-600 mt-1">
                Highest Consumer in <span className="font-semibold text-slate-800 uppercase">{selectedTagKey}</span>:
                {' '}
                <strong className="text-slate-900 text-sm font-bold bg-[#FF9900]/20 px-1.5 py-0.5 rounded text-[#131921]">
                  {topTagForService.tagName} → ₹{(topTagForService.amount ?? 0).toLocaleString('en-IN')}
                </strong>{' '}
                <span className="text-slate-500">
                  (Aggregated directly from Cloud Budget records)
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1">
                No consumption recorded for {highlightService} under tag dimension {selectedTagKey}.
              </p>
            )}
          </div>
        </div>

        {/* Quick search input */}
        <div className="relative w-full md:w-56">
          <input
            type="text"
            placeholder={`Search ${analysisMode === 'tag_to_service' ? selectedTagKey : 'services'}...`}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-300 rounded-md pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#FF9900]"
          />
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
        </div>
      </div>

      {/* Cross-Reference Breakdown Table */}
      {analysisMode === 'tag_to_service' ? (
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-[#131921] text-white">
              <tr>
                <th className="px-4 py-3 text-left font-bold tracking-wider uppercase">
                  Tag ({selectedTagKey})
                </th>
                <th className="px-3 py-3 text-right font-bold tracking-wider uppercase">
                  Compute (₹)
                </th>
                <th className="px-3 py-3 text-right font-bold tracking-wider uppercase">
                  Database (₹)
                </th>
                <th className="px-3 py-3 text-right font-bold tracking-wider uppercase">
                  Storage (₹)
                </th>
                <th className="px-3 py-3 text-right font-bold tracking-wider uppercase">
                  Networking (₹)
                </th>
                <th className="px-3 py-3 text-right font-bold tracking-wider uppercase">
                  Analytics (₹)
                </th>
                <th className="px-4 py-3 text-right font-bold tracking-wider uppercase bg-slate-800 text-[#FF9900]">
                  Total Tag Spend
                </th>
                <th className="px-4 py-3 text-left font-bold tracking-wider uppercase">
                  Top Consumed Service
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100 text-slate-800">
              {filteredTagRecords.map((item, idx) => {
                const isHighlightRow = topTagForService && item.tagName === topTagForService.tagName;
                return (
                  <tr
                    key={item.tagName}
                    className={`hover:bg-slate-50 transition-colors ${
                      isHighlightRow ? 'bg-amber-50/60 font-semibold' : idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'
                    }`}
                  >
                    <td className="px-4 py-3 font-bold text-slate-900 flex items-center space-x-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#FF9900]"></span>
                      <span className="capitalize">{item.tagName}</span>
                    </td>
                    <td
                      className={`px-3 py-3 text-right ${
                        highlightService === 'Compute' ? 'font-bold text-[#FF9900] bg-[#FF9900]/10' : ''
                      }`}
                    >
                      ₹{(item.services['Compute'] || 0).toLocaleString('en-IN')}
                    </td>
                    <td
                      className={`px-3 py-3 text-right ${
                        highlightService === 'Database' ? 'font-bold text-blue-600 bg-blue-50' : ''
                      }`}
                    >
                      ₹{(item.services['Database'] || 0).toLocaleString('en-IN')}
                    </td>
                    <td
                      className={`px-3 py-3 text-right ${
                        highlightService === 'Storage' ? 'font-bold text-emerald-600 bg-emerald-50' : ''
                      }`}
                    >
                      ₹{(item.services['Storage'] || 0).toLocaleString('en-IN')}
                    </td>
                    <td
                      className={`px-3 py-3 text-right ${
                        highlightService === 'Networking' ? 'font-bold text-purple-600 bg-purple-50' : ''
                      }`}
                    >
                      ₹{(item.services['Networking'] || 0).toLocaleString('en-IN')}
                    </td>
                    <td
                      className={`px-3 py-3 text-right ${
                        highlightService === 'Analytics' ? 'font-bold text-cyan-600 bg-cyan-50' : ''
                      }`}
                    >
                      ₹{(item.services['Analytics'] || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 bg-slate-50">
                      ₹{(item.total ?? 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-medium">
                      <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-slate-100 border border-slate-200">
                        {item.topService}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* Service -> Tags Table */
        <div className="overflow-x-auto border border-slate-200 rounded-lg">
          <table className="min-w-full divide-y divide-slate-200 text-xs">
            <thead className="bg-[#131921] text-white">
              <tr>
                <th className="px-4 py-3 text-left font-bold tracking-wider uppercase">
                  AWS Service
                </th>
                <th className="px-4 py-3 text-right font-bold tracking-wider uppercase bg-slate-800 text-[#FF9900]">
                  Total Incurred Cost
                </th>
                <th className="px-4 py-3 text-left font-bold tracking-wider uppercase">
                  Top Consuming Tags ({selectedTagKey.toUpperCase()})
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-slate-100 text-slate-800">
              {filteredServiceRecords.map((item, idx) => {
                const topTags = Object.entries(item.tags)
                  .sort((a, b) => (Number(b[1]) || 0) - (Number(a[1]) || 0))
                  .slice(0, 4);

                return (
                  <tr
                    key={item.service}
                    className={`hover:bg-slate-50 transition-colors ${idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/40'}`}
                  >
                    <td className="px-4 py-3 font-bold text-slate-900">
                      <div className="flex items-center space-x-2">
                        <span className="w-2 h-2 rounded-full bg-[#FF9900]"></span>
                        <span>{item.service}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-slate-900 bg-slate-50">
                      ₹{item.total.toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {topTags.map(([tagVal, spend]) => (
                          <span
                            key={tagVal}
                            className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200"
                          >
                            <strong className="mr-1">{tagVal}:</strong> ₹{Number(spend).toLocaleString()}
                          </span>
                        ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Summary Footer Note */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 pt-1">
        <div className="flex items-center space-x-1.5">
          <HelpCircle className="w-3.5 h-3.5 text-slate-400" />
          <span>Tags are parsed from Cloud Budget tags column (e.g. team, project, env, bu).</span>
        </div>
        <div>
          Showing {analysisMode === 'tag_to_service' ? filteredTagRecords.length : filteredServiceRecords.length} items
          under dimension <strong>{selectedTagKey.toUpperCase()}</strong>
        </div>
      </div>
    </section>
  );
};
