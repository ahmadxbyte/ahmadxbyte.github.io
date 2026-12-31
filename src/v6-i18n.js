/* ==========================================================================
   ManageMoney v6 — Complete Multi-Language Layer (ID / EN / JA)
   Translates static DOM labels, v6 dynamic widgets, modals, popovers,
   login screen, and pricing cards without breaking dynamic numbers/names.
   ========================================================================== */
(function () {
  'use strict';

  const LANG_KEY = 'mm_lang';
  const SUPPORTED = ['id', 'en', 'ja'];
  const textOrigMap = new WeakMap();

  function isEligibleForCustomLang() {
    if (typeof state === 'undefined' || !state || !state.token) return true;
    const rawTier = String(state.user?.tier || '').trim().toLowerCase();
    if (rawTier === 'extra' || rawTier === 'family') return true;
    if (typeof getUserTier === 'function') {
      const t = getUserTier();
      if (t === 'extra' || t === 'family') return true;
    }
    if (typeof getTierRank === 'function') return getTierRank() >= 3;
    return false;
  }

  function resolveLang() {
    try {
      const saved = String(localStorage.getItem(LANG_KEY) || 'id').toLowerCase();
      if (!SUPPORTED.includes(saved)) return 'id';
      if (saved === 'id') return 'id';
      return isEligibleForCustomLang() ? saved : 'id';
    } catch {
      return 'id';
    }
  }

  // Override getEffectiveLang so Family tier users also get EN/JA support
  const origGetEffectiveLang = window.getEffectiveLang;
  window.getEffectiveLang = function () {
    const lang = resolveLang();
    if (lang !== 'id') return lang;
    return typeof origGetEffectiveLang === 'function' ? origGetEffectiveLang() : 'id';
  };

  const EXACT = {
    en: {
      // Navigation & Headers
      'Beranda': 'Home',
      'Mutasi': 'Activity',
      'Dompet': 'Wallets',
      'Rencana': 'Plans',
      'Laporan': 'Reports',
      'Laporan Keuangan': 'Financial Reports',
      'Pengaturan': 'Settings',
      'Pengaturan Akun': 'Account Settings',
      'Mode Family': 'Family Mode',
      'Kembali ke Mode Pribadi': 'Back to Personal Mode',
      'Dokumen': 'Documents',
      'Aset': 'Assets',
      'Aset Saya': 'My Assets',
      'Performa Aset': 'Asset Performance',
      'Analisa AI': 'AI Analysis',
      'Tanya AI Clown': 'Ask AI Clown',
      'Tanya AI': 'Ask AI',
      'Bantuan & Aduan Admin': 'Help & Support',
      'Keluar Akun': 'Log Out',
      'Keluar': 'Log Out',
      'Ganti ke Mode Gelap': 'Switch to Dark Mode',
      'Ganti ke Mode Terang': 'Switch to Light Mode',
      'Gelap': 'Dark',
      'Terang': 'Light',
      'Ganti Tema': 'Toggle Theme',
      'Aplikasi Lainnya': 'Other Apps',

      // Dashboard & KPIs
      'Saldo total': 'Total balance',
      'Total Saldo': 'Total Balance',
      'Pemasukan Bulan Ini': 'Monthly Income',
      'Pengeluaran Bulan Ini': 'Monthly Expense',
      'Arus Kas Bersih': 'Net Cashflow',
      'Arus Kas': 'Cashflow',
      'Aman Belanja Hari Ini': 'Safe to Spend Today',
      'Transaksi Terbaru': 'Recent Transactions',
      'Lihat Semua': 'View All',
      'Ringkasan Kas': 'Cash Summary',
      'Saham & Investasi': 'Stocks & Investments',
      'Skor Kesehatan Keuangan': 'Financial Health Score',
      'Dana Darurat': 'Emergency Fund',
      'Rasio Utang': 'Debt Ratio',
      'Grafik Arus Kas': 'Cashflow Chart',
      'Distribusi Pengeluaran': 'Expense Breakdown',
      'Pengeluaran per Kategori': 'Spending by Category',
      'Tidak ada transaksi': 'No transactions yet',
      'Belum ada transaksi tercatat.': 'No transactions recorded yet.',

      // Notifications popover
      'Notifikasi & Pengingat': 'Notifications & Reminders',
      'Notifikasi': 'Notifications',
      'Semua aman terkendali': 'All clear & on track',
      'Tandai semua dibaca': 'Mark all read',
      'Tandai dibaca': 'Mark read',
      'Baca Semua': 'Mark All Read',
      'Dibaca': 'Read',
      'Tidak ada notifikasi atau tagihan mendesak saat ini.': 'No urgent notifications or bills right now.',
      'Buka Tagihan & Langganan': 'Open Bills & Subscriptions',
      'Aktifkan Notifikasi': 'Enable Notifications',
      'Aktifkan Notifikasi HP': 'Enable Push Notifications',
      'Izin Notifikasi': 'Notification Permission',
      'Notifikasi Aktif': 'Notifications Enabled',
      'Notifikasi Ditolak': 'Notifications Blocked',
      'Notifikasi Web Push': 'Web Push Notifications',

      // Quick Add & Transactions
      'Catat Transaksi': 'Add Transaction',
      'Tambah Transaksi': 'Add Transaction',
      'Edit Transaksi': 'Edit Transaction',
      'Scan Struk AI': 'Scan Receipt AI',
      'Scan Struk': 'Scan Receipt',
      'Pemasukan': 'Income',
      'Pengeluaran': 'Expense',
      'Transfer': 'Transfer',
      'Semua': 'All',
      'Masuk': 'In',
      'Keluar': 'Out',
      'Lunas': 'Paid',
      'Belum Lunas': 'Unpaid',
      'Talangan': 'Advance / Receivable',
      'Pengembalian Talangan': 'Advance Repayment',
      'Mencatat Pemasukan...': 'Recording Income...',
      'Mencatat Pengeluaran...': 'Recording Expense...',
      'Memproses Transfer...': 'Processing Transfer...',
      'Memperbarui saldo dan catatan transaksi.': 'Updating balance and transaction log.',
      'Semua Tipe': 'All Types',
      'Semua Kategori': 'All Categories',
      'Semua Dompet': 'All Wallets',
      'Cari transaksi...': 'Search transactions...',
      'Cari judul, kategori, atau dompet...': 'Search title, category, or wallet...',
      'Filter': 'Filter',
      'Reset Filter': 'Reset Filter',

      // Wallets & Plans
      'Tambah Dompet': 'Add Wallet',
      'Dompet Utama': 'Primary Wallet',
      'UTAMA': 'PRIMARY',
      'Anggaran': 'Budgets',
      'Anggaran Bulanan': 'Monthly Budgets',
      'Tambah Anggaran': 'Add Budget',
      'Target Tabungan': 'Savings Goals',
      'Target': 'Goals',
      'Tambah Target': 'Add Goal',
      'Tagihan & Langganan': 'Bills & Subscriptions',
      'Tagihan': 'Bills',
      'Langganan': 'Subscriptions',
      'Hutang & Piutang': 'Debts & Receivables',
      'Hutang': 'Debts',
      'Piutang': 'Receivables',
      'Cicilan': 'Installments',
      'Transaksi Berulang': 'Recurring Transactions',
      'Patungan': 'Shared Split',
      'Tabungan Bersama': 'Shared Goals',

      // Settings & Profile
      'Akun & Keamanan': 'Account & Security',
      'Profil, password, lisensi, biometrik & referral': 'Profile, password, license, biometrics & referral',
      'Profil Akun': 'Account Profile',
      'Upload Foto': 'Upload Photo',
      'Hapus Foto': 'Delete Photo',
      'Nama Lengkap': 'Full Name',
      'Simpan Profil': 'Save Profile',
      'Preferensi Keuangan': 'Financial Preferences',
      'Tanggal Awal Bulan': 'Month Start Day',
      'Bahasa Aplikasi': 'App Language',
      'Bahasa': 'Language',
      'Backup & Reset': 'Backup & Reset',
      'Reset Data': 'Reset Data',
      'Ganti Password': 'Change Password',
      'Password Lama': 'Current Password',
      'Password Baru': 'New Password',
      'Kode Lisensi': 'License Code',
      'Program Referral': 'Referral Program',
      'Versi Aplikasi': 'App Version',
      'Cek Pembaruan': 'Check for Updates',
      'Sinkronkan': 'Sync',
      'Sinkronisasi': 'Sync',
      'Online': 'Online',
      'Offline': 'Offline',

      // Common actions
      'Simpan': 'Save',
      'Batal': 'Cancel',
      'Tutup': 'Close',
      'Edit': 'Edit',
      'Hapus': 'Delete',
      'Ya': 'Yes',
      'Tidak': 'No',
      'Tambah': 'Add',
      'Konfirmasi': 'Confirm',
      'Pratinjau Lampiran': 'Attachment Preview',
      'Lampiran': 'Attachment',
      'Catatan': 'Notes',
      'Tanggal': 'Date',
      'Kategori': 'Category',
      'Nominal': 'Amount',
      'Judul': 'Title',
      'Status': 'Status',
      'Memproses...': 'Processing...',
      'Mohon tunggu sebentar, jangan tutup halaman ini.': 'Please wait, do not close this page.',

      // Auth & Pricing
      'Catat arus kas, anggaran & arsip bukti kwitansi secara aman.': 'Track cashflow, budgets & receipt archives securely.',
      'Masuk': 'Sign In',
      'Daftar Akun': 'Create Account',
      'Lupa Password?': 'Forgot Password?',
      'Masuk ke Dashboard': 'Sign In to Dashboard',
      'Masuk dengan Face ID / Sidik Jari': 'Sign In with Face ID / Touch ID',
      'Trial 7 Hari (Medium)': '7-Day Trial (Medium)',
      'Pakai Kode Lisensi': 'Use License Code',
      'Minimal 6 karakter': 'Minimum 6 characters',
      'Email': 'Email',
      'Password': 'Password',
      'Mata Uang': 'Currency',
      'Beli via Telegram': 'Buy via Telegram',
      'Pilih Paket': 'Choose a Plan',
      'Paket Small': 'Small Plan',
      'Paket Medium': 'Medium Plan',
      'Paket Extra': 'Extra Plan',
      'Paket Family': 'Family Plan',
      'POPULER': 'POPULAR',
      'LENGKAP': 'COMPLETE',
      'KELUARGA': 'FAMILY',
      '9 + 3 Bulan (12 Bulan)': '9 + 3 Months (12 Months)',
      '12 + 3 Bulan (15 Bulan)': '12 + 3 Months (15 Months)',
      '12 + 6 Bulan (18 Bulan)': '12 + 6 Months (18 Months)',
      '12 + 6 Bulan (18 Bulan) • Maks 5 User': '12 + 6 Months (18 Months) • Up to 5 Users',
      'Semua fitur Paket Small': 'Everything in Small Plan',
      'Semua fitur Paket Medium': 'Everything in Medium Plan',
      'Semua fitur lengkap Paket Extra di Mode Pribadi': 'All Extra Plan features in Personal Mode',
      'Tampilan v6 Modern (Mode Terang & Gelap + Motif Batik)': 'Modern v6 UI (Light & Dark + Batik Motif)',
      'Ringkasan Saldo Total & Arus Kas (Kartu Pemasukan/Pengeluaran Berwarna)': 'Total Balance & Cashflow Summary (Colored KPI Cards)',
      'Catat Pemasukan, Pengeluaran, Transfer & Filter Mutasi': 'Track Income, Expenses, Transfers & Activity Filters',
      'Dompet Tumpuk Interaktif (Pilih Dompet Utama & Pisah Saldo Investasi RDPU)': 'Interactive Stacked Wallets (Primary Pick & Separate RDPU)',
      'Sembunyikan / Tampilkan Saldo Animasi Per Angka': 'Per-Digit Animated Hide / Show Balance',
      'Program Referral & Lupa Password OTP Email': 'Referral Program & Email OTP Password Reset',
      'Aman Belanja Hari Ini (Otomatis sesuai Tanggal Awal Bulan)': 'Daily Safe-to-Spend (Synced to Billing Start Day)',
      'Mode Offline-First + Cache Thumbnail Instan': 'Offline-First Mode + Instant Thumbnail Cache',
      'Kunci & Masuk Cepat dengan Face ID / Sidik Jari': 'Quick Unlock with Face ID / Touch ID',
      'Anggaran Bulanan, Target Tabungan & Pengingat Tagihan': 'Monthly Budgets, Savings Goals & Bill Reminders',
      'Simpan Lampiran Struk ke Google Drive & Ekspor Laporan Excel/PDF': 'Save Receipts to Google Drive & Export Excel/PDF Reports',
      'Foto Profil Tersinkron di Semua Perangkat': 'Profile Photo Synced Across All Devices',
      'Notifikasi HP (Web Push) & Dynamic Island': 'Push Notifications (Web Push) & Dynamic Island',
      'Patungan / Langganan Bersama (Undang 1 teman)': 'Shared Subscriptions & Splits (Invite 1 friend)',
      'Asisten Keuangan AI Clown (GPT-6 Luna) + Scan Struk Kamera Langsung': 'AI Clown Assistant (GPT-6 Luna) + Direct Camera Receipt Scan',
      'Analisa Portofolio & Grafik Performa Aset Modern (Reksa Dana, Saham & Kripto)': 'Portfolio Analysis & Modern Asset Performance Charts',
      'Analisa 50 Saham Indonesia, 50 Saham Global & 50 Kripto': 'Analyze 50 IDX Stocks, 50 Global Stocks & 50 Crypto',
      'Skor Kesehatan Keuangan (0–100), Dana Darurat & Rasio Utang': 'Financial Health Score (0–100), Emergency Fund & Debt Ratio',
      'Multi-Bahasa Lengkap (Indonesia, English, 日本語)': 'Full Multi-Language (Indonesia, English, 日本語)',
      'Patungan & Tabungan Bersama (Hingga 10 teman + Notifikasi HP)': 'Shared Splits & Goals (Up to 10 friends + Push Notif)',
      'Mode Family (Sinkronisasi Pasutri / Keluarga hingga 5 User)': 'Family Mode (Sync Couple / Family up to 5 Users)',
      'Dompet Bersama & Catatan Kas Keluarga Real-time': 'Shared Family Wallets & Real-time Cashbook',
      'Tagihan Keluarga Anti Double-Bayar (Status Lunas oleh Siapa)': 'Anti Double-Pay Family Bills (Paid-by Tracking)',
      'Notifikasi Otomatis ke Anggota saat Tagihan / Transaksi Dicatat': 'Auto Notifications to Members on Bills & Transactions',
    },
    ja: {
      // Navigation & Headers
      'Beranda': 'ホーム',
      'Mutasi': '取引履歴',
      'Dompet': '財布',
      'Rencana': 'プラン',
      'Laporan': 'レポート',
      'Laporan Keuangan': '財務レポート',
      'Pengaturan': '設定',
      'Pengaturan Akun': 'アカウント設定',
      'Mode Family': 'ファミリーモード',
      'Kembali ke Mode Pribadi': '個人モードに戻る',
      'Dokumen': '書類',
      'Aset': '資産',
      'Aset Saya': '保有資産',
      'Performa Aset': '資産推移',
      'Analisa AI': 'AI分析',
      'Tanya AI Clown': 'AI Clownに質問',
      'Tanya AI': 'AIに質問',
      'Bantuan & Aduan Admin': 'ヘルプ・サポート',
      'Keluar Akun': 'ログアウト',
      'Keluar': 'ログアウト',
      'Ganti ke Mode Gelap': 'ダークモードに切替',
      'Ganti ke Mode Terang': 'ライトモードに切替',
      'Gelap': 'ダーク',
      'Terang': 'ライト',
      'Ganti Tema': 'テーマ切替',
      'Aplikasi Lainnya': 'その他のアプリ',

      // Dashboard & KPIs
      'Saldo total': '合計残高',
      'Total Saldo': '合計残高',
      'Pemasukan Bulan Ini': '今月の収入',
      'Pengeluaran Bulan Ini': '今月の支出',
      'Arus Kas Bersih': '純キャッシュフロー',
      'Arus Kas': 'キャッシュフロー',
      'Aman Belanja Hari Ini': '本日の利用可能目安',
      'Transaksi Terbaru': '最近の取引',
      'Lihat Semua': 'すべて表示',
      'Ringkasan Kas': '収支サマリー',
      'Saham & Investasi': '株式・投資',
      'Skor Kesehatan Keuangan': '財務健全性スコア',
      'Dana Darurat': '緊急資金',
      'Rasio Utang': '負債比率',
      'Grafik Arus Kas': '収支グラフ',
      'Distribusi Pengeluaran': '支出内訳',
      'Pengeluaran per Kategori': 'カテゴリ別支出',
      'Tidak ada transaksi': '取引がありません',
      'Belum ada transaksi tercatat.': 'まだ取引が記録されていません。',

      // Notifications popover
      'Notifikasi & Pengingat': '通知・リマインダー',
      'Notifikasi': '通知',
      'Semua aman terkendali': 'すべて順調です',
      'Tandai semua dibaca': 'すべて既読',
      'Tandai dibaca': '既読',
      'Baca Semua': 'すべて既読',
      'Dibaca': '既読',
      'Tidak ada notifikasi atau tagihan mendesak saat ini.': '現在、緊急の通知や請求はありません。',
      'Buka Tagihan & Langganan': '請求・定期支払いを開く',
      'Aktifkan Notifikasi': '通知を有効化',
      'Aktifkan Notifikasi HP': 'プッシュ通知を有効化',
      'Izin Notifikasi': '通知の許可',
      'Notifikasi Aktif': '通知オン',
      'Notifikasi Ditolak': '通知拒否',
      'Notifikasi Web Push': 'Webプッシュ通知',

      // Quick Add & Transactions
      'Catat Transaksi': '取引を記録',
      'Tambah Transaksi': '取引を追加',
      'Edit Transaksi': '取引を編集',
      'Scan Struk AI': 'AIレシート読取',
      'Scan Struk': 'レシート読取',
      'Pemasukan': '収入',
      'Pengeluaran': '支出',
      'Transfer': '振替',
      'Semua': 'すべて',
      'Masuk': '入金',
      'Keluar': '出金',
      'Lunas': '支払済',
      'Belum Lunas': '未払い',
      'Talangan': '立替金',
      'Pengembalian Talangan': '立替返済',
      'Mencatat Pemasukan...': '収入を記録中...',
      'Mencatat Pengeluaran...': '支出を記録中...',
      'Memproses Transfer...': '振替を処理中...',
      'Memperbarui saldo dan catatan transaksi.': '残高と取引履歴を更新しています。',
      'Semua Tipe': 'すべての種別',
      'Semua Kategori': 'すべてのカテゴリ',
      'Semua Dompet': 'すべての財布',
      'Cari transaksi...': '取引を検索...',
      'Cari judul, kategori, atau dompet...': 'タイトル・カテゴリ・財布で検索...',
      'Filter': 'フィルター',
      'Reset Filter': 'フィルター解除',

      // Wallets & Plans
      'Tambah Dompet': '財布を追加',
      'Dompet Utama': 'メイン財布',
      'UTAMA': 'メイン',
      'Anggaran': '予算',
      'Anggaran Bulanan': '月間予算',
      'Tambah Anggaran': '予算を追加',
      'Target Tabungan': '貯蓄目標',
      'Target': '目標',
      'Tambah Target': '目標を追加',
      'Tagihan & Langganan': '請求・定期支払い',
      'Tagihan': '請求',
      'Langganan': '定期支払い',
      'Hutang & Piutang': '借入・債権',
      'Hutang': '借入',
      'Piutang': '債権',
      'Cicilan': '分割払い',
      'Transaksi Berulang': '定期取引',
      'Patungan': '割り勘',
      'Tabungan Bersama': '共同貯蓄',

      // Settings & Profile
      'Akun & Keamanan': 'アカウントとセキュリティ',
      'Profil, password, lisensi, biometrik & referral': 'プロフィール、パスワード、ライセンス、生体認証、紹介',
      'Profil Akun': 'プロフィール',
      'Upload Foto': '写真アップロード',
      'Hapus Foto': '写真を削除',
      'Nama Lengkap': '氏名',
      'Simpan Profil': 'プロフィール保存',
      'Preferensi Keuangan': '財務設定',
      'Tanggal Awal Bulan': '月次開始日',
      'Bahasa Aplikasi': 'アプリ言語',
      'Bahasa': '言語',
      'Backup & Reset': 'バックアップと初期化',
      'Reset Data': 'データ初期化',
      'Ganti Password': 'パスワード変更',
      'Password Lama': '現在のパスワード',
      'Password Baru': '新しいパスワード',
      'Kode Lisensi': 'ライセンスコード',
      'Program Referral': '紹介プログラム',
      'Versi Aplikasi': 'アプリバージョン',
      'Cek Pembaruan': '更新を確認',
      'Sinkronkan': '同期',
      'Sinkronisasi': '同期',
      'Online': 'オンライン',
      'Offline': 'オフライン',

      // Common actions
      'Simpan': '保存',
      'Batal': 'キャンセル',
      'Tutup': '閉じる',
      'Edit': '編集',
      'Hapus': '削除',
      'Ya': 'はい',
      'Tidak': 'いいえ',
      'Tambah': '追加',
      'Konfirmasi': '確認',
      'Pratinjau Lampiran': '添付プレビュー',
      'Lampiran': '添付ファイル',
      'Catatan': 'メモ',
      'Tanggal': '日付',
      'Kategori': 'カテゴリ',
      'Nominal': '金額',
      'Judul': 'タイトル',
      'Status': 'ステータス',
      'Memproses...': '処理中...',
      'Mohon tunggu sebentar, jangan tutup halaman ini.': 'しばらくお待ちください。画面を閉じないでください。',

      // Auth & Pricing
      'Catat arus kas, anggaran & arsip bukti kwitansi secara aman.': 'キャッシュフロー、予算、領収書アーカイブを安全に管理。',
      'Masuk': 'ログイン',
      'Daftar Akun': '新規登録',
      'Lupa Password?': 'パスワードをお忘れですか？',
      'Masuk ke Dashboard': 'ダッシュボードへ',
      'Masuk dengan Face ID / Sidik Jari': 'Face ID / 指紋認証でログイン',
      'Trial 7 Hari (Medium)': '7日間トライアル (Medium)',
      'Pakai Kode Lisensi': 'ライセンスコードを使う',
      'Minimal 6 karakter': '6文字以上',
      'Email': 'メールアドレス',
      'Password': 'パスワード',
      'Mata Uang': '通貨',
      'Beli via Telegram': 'Telegramで購入',
      'Pilih Paket': 'プランを選択',
      'Paket Small': 'Smallプラン',
      'Paket Medium': 'Mediumプラン',
      'Paket Extra': 'Extraプラン',
      'Paket Family': 'Familyプラン',
      'POPULER': '人気',
      'LENGKAP': '完全版',
      'KELUARGA': '家族向け',
      '9 + 3 Bulan (12 Bulan)': '9 + 3ヶ月 (12ヶ月)',
      '12 + 3 Bulan (15 Bulan)': '12 + 3ヶ月 (15ヶ月)',
      '12 + 6 Bulan (18 Bulan)': '12 + 6ヶ月 (18ヶ月)',
      '12 + 6 Bulan (18 Bulan) • Maks 5 User': '12 + 6ヶ月 (18ヶ月) • 最大5名',
      'Semua fitur Paket Small': 'Smallプランの全機能',
      'Semua fitur Paket Medium': 'Mediumプランの全機能',
      'Semua fitur lengkap Paket Extra di Mode Pribadi': '個人モードでExtraの全機能を利用可能',
      'Tampilan v6 Modern (Mode Terang & Gelap + Motif Batik)': 'モダンv6デザイン（ライト＆ダーク＋バティック模様）',
      'Ringkasan Saldo Total & Arus Kas (Kartu Pemasukan/Pengeluaran Berwarna)': '合計残高＆収支サマリー（カラーKPIカード）',
      'Catat Pemasukan, Pengeluaran, Transfer & Filter Mutasi': '収入・支出・振替の記録と履歴フィルター',
      'Dompet Tumpuk Interaktif (Pilih Dompet Utama & Pisah Saldo Investasi RDPU)': '重ねカード財布（メイン選択＆投資残高分離）',
      'Sembunyikan / Tampilkan Saldo Animasi Per Angka': '1桁ずつの残高表示・非表示アニメーション',
      'Program Referral & Lupa Password OTP Email': '紹介プログラム＆メールOTPパスワード再設定',
      'Aman Belanja Hari Ini (Otomatis sesuai Tanggal Awal Bulan)': '本日の利用可能目安（開始日連動）',
      'Mode Offline-First + Cache Thumbnail Instan': 'オフライン優先＋サムネイル高速キャッシュ',
      'Kunci & Masuk Cepat dengan Face ID / Sidik Jari': 'Face ID / 指紋認証で高速ロック解除',
      'Anggaran Bulanan, Target Tabungan & Pengingat Tagihan': '月間予算・貯蓄目標・請求リマインダー',
      'Simpan Lampiran Struk ke Google Drive & Ekspor Laporan Excel/PDF': 'Googleドライブ保存＆Excel/PDF出力',
      'Foto Profil Tersinkron di Semua Perangkat': '全端末でプロフィール写真を同期',
      'Notifikasi HP (Web Push) & Dynamic Island': 'プッシュ通知（Web Push）＆Dynamic Island',
      'Patungan / Langganan Bersama (Undang 1 teman)': '共同サブスク・割り勘（1名招待）',
      'Asisten Keuangan AI Clown (GPT-6 Luna) + Scan Struk Kamera Langsung': 'AI Clown (GPT-6 Luna)＋カメラレシート読取',
      'Analisa Portofolio & Grafik Performa Aset Modern (Reksa Dana, Saham & Kripto)': 'ポートフォリオ分析＆最新資産グラフ',
      'Analisa 50 Saham Indonesia, 50 Saham Global & 50 Kripto': 'インドネシア株50・米国株50・暗号資産50を分析',
      'Skor Kesehatan Keuangan (0–100), Dana Darurat & Rasio Utang': '財務スコア(0-100)・緊急資金・負債比率',
      'Multi-Bahasa Lengkap (Indonesia, English, 日本語)': '完全多言語対応（ID / EN / 日本語）',
      'Patungan & Tabungan Bersama (Hingga 10 teman + Notifikasi HP)': '共同割り勘・貯蓄（最大10名＋通知）',
      'Mode Family (Sinkronisasi Pasutri / Keluarga hingga 5 User)': 'ファミリーモード（最大5名同期）',
      'Dompet Bersama & Catatan Kas Keluarga Real-time': '共有財布＆リアルタイム家計簿',
      'Tagihan Keluarga Anti Double-Bayar (Status Lunas oleh Siapa)': '二重払い防止の家族請求（支払者表示）',
      'Notifikasi Otomatis ke Anggota saat Tagihan / Transaksi Dicatat': '請求・取引記録時のメンバー自動通知',
    },
  };

  const PATTERNS = [
    {
      re: /^(\d+)\s+Dompet Aktif$/i,
      en: (_, n) => `${n} Active Wallet${Number(n) === 1 ? '' : 's'}`,
      ja: (_, n) => `${n}個の有効な財布`,
    },
    {
      re: /^Hemat\s+(\d+%)$/i,
      en: (_, p) => `Saved ${p}`,
      ja: (_, p) => `貯蓄 ${p}`,
    },
    {
      re: /^(\d+)\s+transaksi$/i,
      en: (_, n) => `${n} transaction${Number(n) === 1 ? '' : 's'}`,
      ja: (_, n) => `${n}件の取引`,
    },
    {
      re: /^Sisa\s+(\d+)\s+hari$/i,
      en: (_, n) => `${n} day${Number(n) === 1 ? '' : 's'} left`,
      ja: (_, n) => `残り${n}日`,
    },
    {
      re: /^Menuju tgl\s+(\d+)$/i,
      en: (_, d) => `Until day ${d}`,
      ja: (_, d) => `${d}日まで`,
    },
    {
      re: /^Menuju tgl\s+(\d+)\s*•\s*Sisa\s+(\d+)\s+hari$/i,
      en: (_, d, n) => `Until day ${d} • ${n} day${Number(n) === 1 ? '' : 's'} left`,
      ja: (_, d, n) => `${d}日まで • 残り${n}日`,
    },
    {
      re: /^Maksimal\s+(\d+)\s+Dompet\s*\/\s*Rekening$/i,
      en: (_, n) => `Up to ${n} Wallets / Accounts`,
      ja: (_, n) => `最大${n}個の財布 / 口座`,
    },
    {
      re: /^Tanggal Awal Bulan:\s*(\d+)$/i,
      en: (_, d) => `Month Start Day: ${d}`,
      ja: (_, d) => `月次開始日: ${d}`,
    },
    {
      re: /^(\d+)\s+belum dibaca$/i,
      en: (_, n) => `${n} unread`,
      ja: (_, n) => `未読 ${n}件`,
    },
  ];

  function translateString(raw, lang) {
    if (!raw || lang === 'id') return raw;
    const dict = EXACT[lang];
    if (!dict) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    const lead = raw.slice(0, raw.indexOf(trimmed));
    const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
    if (Object.prototype.hasOwnProperty.call(dict, trimmed)) {
      return lead + dict[trimmed] + trail;
    }
    for (let i = 0; i < PATTERNS.length; i++) {
      const p = PATTERNS[i];
      if (p.re.test(trimmed)) {
        return lead + trimmed.replace(p.re, p[lang]) + trail;
      }
    }
    return raw;
  }

  window.mmT = function (text) {
    return translateString(String(text ?? ''), resolveLang());
  };

  function skipElement(el) {
    if (!el || el.nodeType !== 1) return true;
    const tag = el.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'SVG' || tag === 'PATH' || tag === 'TEXTAREA') return true;
    if (el.classList && (el.classList.contains('mono') || el.classList.contains('v6-mask-target'))) {
      const txt = (el.textContent || '').trim();
      if (/^[+-]?Rp\s|^[\d.,\s%xRp+-]+$/.test(txt)) return true;
    }
    return false;
  }

  let isApplying = false;
  let observerTimer = null;

  function applyFullI18n(rootEl) {
    if (isApplying) return;
    isApplying = true;
    try {
      const lang = resolveLang();
      const root = rootEl || document.body;
      if (!root) return;

      document.documentElement.lang = lang;

      // Attributes: placeholder, title, aria-label
      const attrNodes = root.querySelectorAll ? root.querySelectorAll('[placeholder], [title], [aria-label]') : [];
      for (let i = 0; i < attrNodes.length; i++) {
        const el = attrNodes[i];
        ['placeholder', 'title', 'aria-label'].forEach((attr) => {
          if (!el.hasAttribute(attr)) return;
          const origKey = `mmOrig_${attr.replace('-', '_')}`;
          if (!el.dataset[origKey]) {
            el.dataset[origKey] = el.getAttribute(attr) || '';
          }
          const origVal = el.dataset[origKey];
          const nextVal = lang === 'id' ? origVal : translateString(origVal, lang);
          if (el.getAttribute(attr) !== nextVal) {
            el.setAttribute(attr, nextVal);
          }
        });
      }

      // Text nodes
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          if (!node.parentElement || skipElement(node.parentElement)) return NodeFilter.FILTER_REJECT;
          const val = node.nodeValue || '';
          if (!val.trim()) return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        },
      });

      let node;
      while ((node = walker.nextNode())) {
        if (!textOrigMap.has(node)) {
          textOrigMap.set(node, node.nodeValue);
        }
        const origText = textOrigMap.get(node);
        const curText = node.nodeValue;
        // If dynamic JS replaced this node's text with a new Indonesian string, refresh stored original
        if (lang !== 'id') {
          const expectedPrev = translateString(origText, lang);
          if (curText !== origText && curText !== expectedPrev && !/[ぁ-んァ-ン一-龯]/.test(curText)) {
            const candidateTranslated = translateString(curText, lang);
            if (candidateTranslated !== curText) {
              textOrigMap.set(node, curText);
              node.nodeValue = candidateTranslated;
              continue;
            }
          }
        }
        const target = lang === 'id' ? origText : translateString(origText, lang);
        if (curText !== target) {
          node.nodeValue = target;
        }
      }
    } finally {
      isApplying = false;
    }
  }

  window.mmApplyFullI18n = applyFullI18n;

  function wrapApplyI18n() {
    if (typeof window.applyI18n === 'function' && !window.applyI18n._mmWrapped) {
      const prev = window.applyI18n;
      const wrapped = function () {
        const res = prev.apply(this, arguments);
        applyFullI18n(document.body);
        return res;
      };
      wrapped._mmWrapped = true;
      window.applyI18n = wrapped;
    }
  }

  function startObserver() {
    if (!document.body || typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => {
      if (isApplying || resolveLang() === 'id') return;
      clearTimeout(observerTimer);
      observerTimer = setTimeout(() => {
        applyFullI18n(document.body);
      }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  wrapApplyI18n();
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      wrapApplyI18n();
      if (resolveLang() !== 'id') applyFullI18n(document.body);
      startObserver();
    });
  } else {
    if (resolveLang() !== 'id') applyFullI18n(document.body);
    startObserver();
  }
})();
