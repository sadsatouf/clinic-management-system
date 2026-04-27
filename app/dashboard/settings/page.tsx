'use client'

import { useState } from 'react'
import { PageHeader } from '@/components/shared/PageHeader'
import { Building2, Clock, Bell, Receipt, Link2, Palette, Save, Loader2, Globe, Shield } from 'lucide-react'
import { cn } from '@/lib/utils'

const settingsSections = [
  { key: 'clinic', label: 'ملف العيادة', icon: <Building2 size={16} /> },
  { key: 'hours', label: 'ساعات العمل', icon: <Clock size={16} /> },
  { key: 'notifications', label: 'الإشعارات', icon: <Bell size={16} /> },
  { key: 'billing', label: 'الفوترة', icon: <Receipt size={16} /> },
  { key: 'localization', label: 'اللغة والمنطقة', icon: <Globe size={16} /> },
  { key: 'branding', label: 'الهوية', icon: <Palette size={16} /> },
  { key: 'security', label: 'الأمان', icon: <Shield size={16} /> },
]

export default function SettingsPage() {
  const [active, setActive] = useState('clinic')
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    await new Promise(r => setTimeout(r, 1000))
    setSaving(false)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="الإعدادات" subtitle="إعدادات العيادة والنظام" />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Settings Navigation */}
        <div className="card p-2">
          <nav className="space-y-0.5">
            {settingsSections.map(s => (
              <button
                key={s.key}
                onClick={() => setActive(s.key)}
                className={cn(
                  'w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-all',
                  active === s.key
                    ? 'bg-[var(--primary)] text-white font-semibold'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)]'
                )}
              >
                {s.icon}
                {s.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="lg:col-span-3 card p-6">
          {/* Clinic Profile */}
          {active === 'clinic' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">ملف العيادة</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">اسم العيادة (عربي)</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="عيادة الشفاء" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">Clinic Name (English)</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="Al-Shifa Clinic" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الهاتف</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="+966-1-234-5678" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">البريد الإلكتروني</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="info@alshifa.com" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">رقم الترخيص</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="XXXXXXXXXX" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">الموقع الإلكتروني</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" placeholder="https://..." dir="ltr" />
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">العنوان</label>
                  <textarea className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" rows={2} placeholder="عنوان العيادة..." />
                </div>
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}

          {/* Working Hours */}
          {active === 'hours' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">ساعات عمل العيادة</h2>
              <p className="text-xs text-[var(--text-muted)]">حدد ساعات العمل الافتراضية للعيادة. يمكن للأطباء تعديل ساعاتهم بشكل فردي.</p>
              <div className="space-y-3">
                {[
                  { day: 'الأحد', open: true }, { day: 'الاثنين', open: true },
                  { day: 'الثلاثاء', open: true }, { day: 'الأربعاء', open: true },
                  { day: 'الخميس', open: true }, { day: 'الجمعة', open: false },
                  { day: 'السبت', open: true },
                ].map(d => (
                  <div key={d.day} className="flex items-center gap-4 py-2 border-b border-[var(--border-light)] last:border-0">
                    <span className="text-sm font-medium text-[var(--text-primary)] w-20">{d.day}</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked={d.open} className="sr-only peer" />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:ring-2 peer-focus:ring-[var(--primary)] rounded-full peer peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                    </label>
                    {d.open ? (
                      <div className="flex items-center gap-2">
                        <input type="time" defaultValue="08:00" className="px-2 py-1 border border-[var(--border)] rounded text-xs font-mono" dir="ltr" />
                        <span className="text-xs text-[var(--text-muted)]">—</span>
                        <input type="time" defaultValue="16:00" className="px-2 py-1 border border-[var(--border)] rounded text-xs font-mono" dir="ltr" />
                      </div>
                    ) : (
                      <span className="text-xs text-red-500 font-medium">مغلق</span>
                    )}
                  </div>
                ))}
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}

          {/* Notifications */}
          {active === 'notifications' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">إعدادات الإشعارات</h2>
              <div className="space-y-4">
                {[
                  { label: 'تذكير المواعيد عبر SMS', desc: 'إرسال رسالة تذكير للمريض قبل الموعد', checked: true },
                  { label: 'إشعار تأكيد الموعد', desc: 'إشعار الطبيب عند تأكيد موعد جديد', checked: true },
                  { label: 'إشعار الفاتورة المتأخرة', desc: 'تنبيه عند تأخر دفع الفاتورة', checked: false },
                  { label: 'ملخص يومي بالبريد', desc: 'إرسال ملخص يومي للمواعيد والإيرادات', checked: true },
                  { label: 'تنبيه مريض جديد', desc: 'إشعار عند تسجيل مريض جديد من البوابة', checked: false },
                ].map(n => (
                  <div key={n.label} className="flex items-start justify-between p-3 rounded-lg border border-[var(--border-light)] hover:bg-[var(--bg-secondary)] transition-colors">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">{n.label}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">{n.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0 mt-0.5">
                      <input type="checkbox" defaultChecked={n.checked} className="sr-only peer" />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:ring-2 peer-focus:ring-[var(--primary)] rounded-full peer peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                    </label>
                  </div>
                ))}
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">وقت التذكير (ساعات قبل الموعد)</label>
                <select className="px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                  <option>1 ساعة</option>
                  <option>2 ساعة</option>
                  <option>4 ساعات</option>
                  <option>24 ساعة</option>
                </select>
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}

          {/* Billing */}
          {active === 'billing' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">إعدادات الفوترة</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">العملة الافتراضية</label>
                  <select className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                    <option value="SAR">SAR — ريال سعودي</option>
                    <option value="AED">AED — درهم إماراتي</option>
                    <option value="KWD">KWD — دينار كويتي</option>
                    <option value="USD">USD — دولار أمريكي</option>
                    <option value="SYP">SYP — ليرة سورية</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">نسبة الضريبة (%)</label>
                  <input type="number" className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="15" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">مهلة السداد (أيام)</label>
                  <input type="number" className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="30" dir="ltr" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">بادئة رقم الفاتورة</label>
                  <input className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]" defaultValue="INV-" dir="ltr" />
                </div>
              </div>
              <div className="flex items-start gap-3 p-3 rounded-lg border border-[var(--border-light)] bg-[var(--bg-secondary)]">
                <Receipt size={16} className="text-[var(--text-muted)] mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-[var(--text-primary)]">الدفع الإلكتروني (Stripe)</p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">لم يتم ربط حساب Stripe بعد</p>
                  <button className="text-xs text-[var(--primary)] font-medium mt-1 hover:underline">ربط الحساب →</button>
                </div>
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}

          {/* Localization */}
          {active === 'localization' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">اللغة والمنطقة</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">اللغة الافتراضية</label>
                  <select className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                    <option>العربية</option>
                    <option>English</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">المنطقة الزمنية</label>
                  <select className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                    <option>Asia/Riyadh (UTC+3)</option>
                    <option>Asia/Dubai (UTC+4)</option>
                    <option>Asia/Kuwait (UTC+3)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تنسيق التاريخ</label>
                  <select className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                    <option>DD/MM/YYYY</option>
                    <option>MM/DD/YYYY</option>
                    <option>YYYY-MM-DD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">تقويم العرض</label>
                  <select className="w-full px-3 py-2 border border-[var(--border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)]">
                    <option>هجري وميلادي</option>
                    <option>ميلادي فقط</option>
                    <option>هجري فقط</option>
                  </select>
                </div>
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}

          {/* Branding */}
          {active === 'branding' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">الهوية البصرية</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">شعار العيادة</label>
                  <div className="border-2 border-dashed border-[var(--border)] rounded-lg p-6 text-center hover:border-[var(--primary-light)] transition-colors cursor-pointer">
                    <Palette size={24} className="mx-auto text-[var(--text-muted)] mb-2" />
                    <p className="text-xs text-[var(--text-muted)]">اسحب الصورة هنا أو انقر للتحميل</p>
                    <p className="text-[10px] text-[var(--text-muted)] mt-1">PNG, JPG حتى 2MB</p>
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">اللون الأساسي</label>
                    <div className="flex items-center gap-2">
                      <input type="color" defaultValue="#2563eb" className="w-10 h-10 rounded border-0 cursor-pointer" />
                      <input className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg text-sm font-mono" defaultValue="#2563eb" dir="ltr" />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">اللون الثانوي</label>
                    <div className="flex items-center gap-2">
                      <input type="color" defaultValue="#0d9488" className="w-10 h-10 rounded border-0 cursor-pointer" />
                      <input className="flex-1 px-3 py-2 border border-[var(--border)] rounded-lg text-sm font-mono" defaultValue="#0d9488" dir="ltr" />
                    </div>
                  </div>
                </div>
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}

          {/* Security */}
          {active === 'security' && (
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">الأمان</h2>
              <div className="space-y-4">
                {[
                  { label: 'المصادقة الثنائية (2FA)', desc: 'إلزام جميع المستخدمين بتفعيل المصادقة الثنائية', checked: false },
                  { label: 'انتهاء الجلسة تلقائياً', desc: 'إنهاء الجلسة بعد 30 دقيقة من عدم النشاط', checked: true },
                  { label: 'تسجيل الدخول الجغرافي', desc: 'تسجيل موقع تسجيل الدخول في السجل', checked: true },
                  { label: 'قفل الحساب', desc: 'قفل الحساب بعد 5 محاولات فاشلة', checked: true },
                ].map(s => (
                  <div key={s.label} className="flex items-start justify-between p-3 rounded-lg border border-[var(--border-light)] hover:bg-[var(--bg-secondary)] transition-colors">
                    <div>
                      <p className="text-sm font-medium text-[var(--text-primary)]">{s.label}</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">{s.desc}</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer flex-shrink-0 mt-0.5">
                      <input type="checkbox" defaultChecked={s.checked} className="sr-only peer" />
                      <div className="w-9 h-5 bg-gray-200 peer-focus:ring-2 peer-focus:ring-[var(--primary)] rounded-full peer peer-checked:bg-[var(--primary)] peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-0.5 after:start-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all" />
                    </label>
                  </div>
                ))}
              </div>
              <SaveButton saving={saving} onSave={handleSave} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function SaveButton({ saving, onSave }: { saving: boolean; onSave: () => void }) {
  return (
    <button
      onClick={onSave}
      disabled={saving}
      className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white gradient-primary rounded-lg hover:opacity-90 disabled:opacity-50 transition-all"
    >
      {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
      حفظ التغييرات
    </button>
  )
}
