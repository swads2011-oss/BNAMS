import React, { useState, useEffect } from 'react';
import { BrowseAuditLog } from '../types/navy';
import { getBrowseAuditLogs, clearBrowseAuditLogs } from '../utils/auditLogger';
import {
  Monitor,
  Smartphone,
  Tablet,
  Search,
  Filter,
  Trash2,
  Download,
  RefreshCw,
  Shield,
  Activity,
  Users,
  Eye,
  CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

export const BrowseAuditLogsView: React.FC = () => {
  const { language } = useLanguage();
  const [logs, setLogs] = useState<BrowseAuditLog[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [deviceFilter, setDeviceFilter] = useState<'all' | 'Computer' | 'Mobile' | 'Tablet'>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  const refreshLogs = () => {
    setLogs(getBrowseAuditLogs());
  };

  useEffect(() => {
    refreshLogs();
    // Refresh periodically if active
    const timer = setInterval(refreshLogs, 10000);
    return () => clearInterval(timer);
  }, []);

  const handleClear = () => {
    if (
      window.confirm(
        language === 'bn'
          ? 'আপনি কি নিশ্চিত যে সকল ব্রাউজিং লগ ডাটা মুছে ফেলতে চান?'
          : 'Are you sure you want to clear all browsing audit logs?'
      )
    ) {
      clearBrowseAuditLogs();
      setLogs([]);
    }
  };

  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const headers = ['Timestamp', 'P_No', 'Name', 'Role', 'Device_Type', 'Device_Details', 'Resolution', 'Action', 'Page'];
    const rows = logs.map((l) => [
      `"${l.timestampFormatted}"`,
      `"${l.pNo}"`,
      `"${l.userName}"`,
      `"${l.userRole}"`,
      `"${l.deviceType}"`,
      `"${l.deviceDetails}"`,
      `"${l.screenResolution}"`,
      `"${l.action}"`,
      `"${l.pageOrFeature}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `bn_browse_audit_logs_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const filteredLogs = logs.filter((log) => {
    const matchesSearch =
      log.pNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.pageOrFeature.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.deviceDetails.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDevice = deviceFilter === 'all' || log.deviceType === deviceFilter;
    const matchesRole = roleFilter === 'all' || log.userRole === roleFilter;

    return matchesSearch && matchesDevice && matchesRole;
  });

  // Calculate metrics
  const totalVisits = logs.length;
  const computerVisits = logs.filter((l) => l.deviceType === 'Computer').length;
  const mobileVisits = logs.filter((l) => l.deviceType === 'Mobile').length;
  const uniqueUsers = new Set(logs.map((l) => l.pNo)).size;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-slate-900 text-white p-6 rounded-2xl border border-slate-800 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-blue-800 rounded-lg text-amber-400">
              <Shield className="w-5 h-5" />
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
              {language === 'bn'
                ? 'ব্রাউজিং ও এক্সেস অডিট লগ (অ্যাডমিন সেন্ট্রাল মনিটরিং)'
                : 'Browsing & Access Audit Logs (Admin Central)'}
            </h2>
          </div>
          <p className="text-xs text-slate-300">
            {language === 'bn'
              ? 'সকল কম্পিউটার এবং মোবাইল ডিভাইস হতে সাইটে প্রবেশের সকল তথ্য ও ব্রাউজিং কার্যক্রম স্বয়ংক্রিয়ভাবে সংরক্ষিত হচ্ছে।'
              : 'Real-time telemetry and access tracking across all computers, tablets, and smartphones.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={refreshLogs}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-lg border border-slate-700 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {language === 'bn' ? 'রিফ্রেশ' : 'Refresh'}
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold rounded-lg transition-colors shadow-sm cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {language === 'bn' ? 'এক্সপোর্ট (CSV)' : 'Export CSV'}
          </button>

          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-950 hover:bg-rose-900 text-rose-200 text-xs font-semibold rounded-lg border border-rose-800 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {language === 'bn' ? 'লগ মুছুন' : 'Clear Logs'}
          </button>
        </div>
      </div>

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{language === 'bn' ? 'মোট ব্রাউজিং হিট' : 'Total Browsing Hits'}</span>
            <Activity className="w-4 h-4 text-blue-900" />
          </div>
          <div className="text-2xl font-extrabold text-slate-900 mt-2 font-mono">
            {totalVisits}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            {language === 'bn' ? 'সকল সেশন ও অ্যাক্টিভিটি' : 'All user activity'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{language === 'bn' ? 'কম্পিউটার ব্রাউজার' : 'Desktop / PC Users'}</span>
            <Monitor className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-700 mt-2 font-mono">
            {computerVisits}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            {language === 'bn' ? 'পিসি / ল্যাপটপ থেকে' : 'From Desktop / Laptop'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{language === 'bn' ? 'মোবাইল ব্রাউজার' : 'Mobile / Smartphone'}</span>
            <Smartphone className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 mt-2 font-mono">
            {mobileVisits}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            {language === 'bn' ? 'স্মার্টফোন ডিভাইস থেকে' : 'From mobile devices'}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-medium">
            <span>{language === 'bn' ? 'অনন্য পি.ও / ইউজার' : 'Unique Users'}</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-extrabold text-purple-700 mt-2 font-mono">
            {uniqueUsers}
          </div>
          <span className="text-[11px] text-slate-400 mt-0.5 block">
            {language === 'bn' ? 'অনন্য ব্যবহারকারী' : 'Distinct user accounts'}
          </span>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'ইউজারনেম, পি.ও, ডিভাইস বা পেজ দিয়ে অনুসন্ধান করুন...'
                  : 'Search by P.No, name, device, or feature...'
              }
              className="w-full pl-9 pr-4 py-2 border rounded-lg text-xs bg-slate-50/50 focus:bg-white focus:ring-1 focus:ring-blue-800 focus:outline-none"
            />
          </div>

          {/* Device Tabs */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto text-xs pb-1 sm:pb-0">
            <button
              onClick={() => setDeviceFilter('all')}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                deviceFilter === 'all'
                  ? 'bg-blue-900 text-white font-bold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {language === 'bn' ? 'সকল ডিভাইস' : 'All Devices'}
            </button>
            <button
              onClick={() => setDeviceFilter('Computer')}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                deviceFilter === 'Computer'
                  ? 'bg-blue-900 text-white font-bold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              {language === 'bn' ? 'কম্পিউটার' : 'Desktop'}
            </button>
            <button
              onClick={() => setDeviceFilter('Mobile')}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                deviceFilter === 'Mobile'
                  ? 'bg-blue-900 text-white font-bold'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              {language === 'bn' ? 'মোবাইল' : 'Mobile'}
            </button>
          </div>
        </div>
      </div>

      {/* Logs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-100/90 border-b border-slate-200 text-slate-700 font-bold uppercase text-[11px] tracking-wider">
              <tr>
                <th className="py-3 px-4">{language === 'bn' ? 'লগ সময়' : 'Timestamp'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'ব্যবহারকারী (P.No / নাম)' : 'User (P.No / Name)'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'ভূমিকা' : 'Role'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'ডিভাইস টাইপ' : 'Device Type'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'ব্রাউজার ও ওএস' : 'Browser & OS'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'কার্যক্রম / পেজ' : 'Action / Page'}</th>
                <th className="py-3 px-4">{language === 'bn' ? 'রেজোলিউশন' : 'Resolution'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500 text-xs">
                    {language === 'bn'
                      ? 'কোনো অডিট লগ পাওয়া যায়নি।'
                      : 'No browsing audit logs found.'}
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-600 whitespace-nowrap">
                      {log.timestampFormatted}
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{log.userName}</div>
                      <div className="font-mono text-[10px] text-blue-900">
                        P.No / ID: {log.pNo}
                      </div>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                        {log.userRole}
                      </span>
                    </td>

                    <td className="py-3 px-4 whitespace-nowrap">
                      {log.deviceType === 'Mobile' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                          <Smartphone className="w-3 h-3 text-amber-600" />
                          মোবাইল (Mobile)
                        </span>
                      ) : log.deviceType === 'Tablet' ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                          <Tablet className="w-3 h-3 text-purple-600" />
                          ট্যাবলেট (Tablet)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                          <Monitor className="w-3 h-3 text-emerald-600" />
                          কম্পিউটার (PC)
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-slate-700 font-mono text-[11px] whitespace-nowrap">
                      {log.deviceDetails}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-semibold text-blue-950">{log.action}</div>
                      <div className="text-[11px] text-slate-500">{log.pageOrFeature}</div>
                    </td>

                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {log.screenResolution}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
