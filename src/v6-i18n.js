/* ==========================================================================
   ManageMoney v6 — Complete Multi-Language Layer (ID / EN / JA)
   Covers static HTML, v6 dynamic UI, modals (success/error/info/confirm/
   loading), phone/Dynamic Island notifications, forms, categories, pricing,
   options, placeholders, titles, and aria-labels.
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

  const origGetEffectiveLang = window.getEffectiveLang;
  window.getEffectiveLang = function () {
    const lang = resolveLang();
    if (lang !== 'id') return lang;
    return typeof origGetEffectiveLang === 'function' ? origGetEffectiveLang() : 'id';
  };

  // Format: [Indonesian, English, Japanese]
  const ENTRIES = [
    // --- Navigation & Headers ---
    ['Beranda', 'Home', 'ホーム'],
    ['Mutasi', 'Activity', '取引履歴'],
    ['Transaksi', 'Transactions', '取引'],
    ['Dompet', 'Wallets', '財布'],
    ['Rencana', 'Plans', 'プラン'],
    ['Laporan', 'Reports', 'レポート'],
    ['Laporan Keuangan', 'Financial Reports', '財務レポート'],
    ['Pengaturan', 'Settings', '設定'],
    ['Pengaturan Akun', 'Account Settings', 'アカウント設定'],
    ['Mode Family', 'Family Mode', 'ファミリーモード'],
    ['Kembali ke Mode Pribadi', 'Back to Personal Mode', '個人モードに戻る'],
    ['Dokumen', 'Documents', '書類'],
    ['Aset', 'Assets', '資産'],
    ['Aset Saya', 'My Assets', '保有資産'],
    ['Performa Aset', 'Asset Performance', '資産推移'],
    ['Analisa AI', 'AI Analysis', 'AI分析'],
    ['Analisa Clown', 'Clown Analysis', 'Clown分析'],
    ['Analisa Keuangan Clown', 'Clown Financial Analysis', 'Clown財務分析'],
    ['Asisten AI Clown', 'AI Clown Assistant', 'AI Clownアシスタント'],
    ['Tanya AI Clown', 'Ask AI Clown', 'AI Clownに質問'],
    ['Tanya AI', 'Ask AI', 'AIに質問'],
    ['Bantuan & Aduan Admin', 'Help & Support', 'ヘルプ・サポート'],
    ['Bantuan Laporan & Email', 'Report & Email Help', 'レポート・メール支援'],
    ['Keluar Akun', 'Log Out', 'ログアウト'],
    ['Keluar', 'Log Out', 'ログアウト'],
    ['Ganti ke Mode Gelap', 'Switch to Dark Mode', 'ダークモードに切替'],
    ['Ganti ke Mode Terang', 'Switch to Light Mode', 'ライトモードに切替'],
    ['Gelap', 'Dark', 'ダーク'],
    ['Terang', 'Light', 'ライト'],
    ['Ganti Tema', 'Toggle Theme', 'テーマ切替'],
    ['Aplikasi Lainnya', 'Other Apps', 'その他のアプリ'],
    ['Menu Akun', 'Account Menu', 'アカウントメニュー'],

    // --- Modal Titles & Common Buttons ---
    ['Berhasil', 'Success', '成功'],
    ['Gagal', 'Failed', '失敗'],
    ['Informasi', 'Information', '情報'],
    ['Konfirmasi', 'Confirm', '確認'],
    ['Selamat!', 'Congratulations!', 'おめでとうございます！'],
    ['Mengerti', 'Got it', '了解'],
    ['OK', 'OK', 'OK'],
    ['Simpan', 'Save', '保存'],
    ['Batal', 'Cancel', 'キャンセル'],
    ['Batal Edit', 'Cancel Edit', '編集をキャンセル'],
    ['Ya, Batalkan', 'Yes, Cancel', 'はい、キャンセル'],
    ['Batalkan Pencatatan', 'Cancel Recording', '記録をキャンセル'],
    ['Tutup', 'Close', '閉じる'],
    ['Edit', 'Edit', '編集'],
    ['Hapus', 'Delete', '削除'],
    ['Ya', 'Yes', 'はい'],
    ['Tidak', 'No', 'いいえ'],
    ['Tambah', 'Add', '追加'],
    ['Tambah (Add)', 'Add', '追加'],
    ['Lanjut', 'Continue', '次へ'],
    ['Kembali', 'Back', '戻る'],
    ['← Kembali', '← Back', '← 戻る'],
    ['Lewati', 'Skip', 'スキップ'],
    ['Nanti', 'Later', 'あとで'],
    ['Nanti Saja', 'Maybe Later', 'あとにする'],
    ['Ulangi', 'Retry', '再試行'],
    ['Muat Ulang', 'Reload', '再読み込み'],
    ['Selesai', 'Done', '完了'],
    ['Salin Kode', 'Copy Code', 'コードをコピー'],
    ['Balas', 'Reply', '返信'],
    ['Bayar', 'Pay', '支払う'],
    ['Atur', 'Configure', '設定'],
    ['Tanya', 'Ask', '質問'],
    ['Uji Koneksi', 'Test Connection', '接続テスト'],
    ['Bagikan (Share)', 'Share', '共有'],
    ['Pilih File', 'Choose File', 'ファイルを選択'],
    ['Pilih File / Galeri', 'Choose File / Gallery', 'ファイル・写真を選択'],
    ['Kamera', 'Camera', 'カメラ'],
    ['Kamera (Scan Struk)', 'Camera (Scan Receipt)', 'カメラ（レシート読取）'],
    ['Scan AI dari Foto', 'AI Scan from Photo', '写真からAI読取'],
    ['Voice', 'Voice', '音声'],
    ['Upload ke Cloud', 'Upload to Cloud', 'クラウドへアップロード'],
    ['Buka di Cloud Storage', 'Open in Cloud Storage', 'クラウドで開く'],
    ['Kirim Pesan', 'Send Message', 'メッセージ送信'],
    ['Aksi', 'Action', '操作'],
    ['Izinkan', 'Allow', '許可'],
    ['Nonaktifkan', 'Disable', '無効化'],
    ['Opsional', 'Optional', '任意'],
    ['Otomatis', 'Automatic', '自動'],
    ['Auto', 'Auto', '自動'],
    ['Update', 'Update', '更新'],
    ['Pratinjau Lampiran', 'Attachment Preview', '添付プレビュー'],
    ['Pratinjau Dokumen', 'Document Preview', '書類プレビュー'],
    ['Lampiran', 'Attachment', '添付ファイル'],
    ['Catatan', 'Notes', 'メモ'],
    ['Catatan (Opsional)', 'Notes (Optional)', 'メモ（任意）'],
    ['Catatan Tambahan', 'Additional Notes', '補足メモ'],
    ['Catatan Pembayaran', 'Payment Notes', '支払いメモ'],
    ['Tanggal', 'Date', '日付'],
    ['Waktu', 'Time', '時刻'],
    ['Kategori', 'Category', 'カテゴリ'],
    ['Nominal', 'Amount', '金額'],
    ['Nominal (Rp)', 'Amount (Rp)', '金額 (Rp)'],
    ['Judul', 'Title', 'タイトル'],
    ['Keterangan', 'Description', '説明'],
    ['Keterangan / Judul', 'Description / Title', '説明 / タイトル'],
    ['Status', 'Status', 'ステータス'],
    ['Status Pembayaran', 'Payment Status', '支払い状況'],
    ['Tipe', 'Type', '種別'],
    ['Tipe Transaksi', 'Transaction Type', '取引種別'],
    ['Durasi', 'Duration', '期間'],
    ['Pasar', 'Market', '市場'],
    ['Topik', 'Topic', 'トピック'],
    ['Pesan', 'Message', 'メッセージ'],
    ['Hari Ini', 'Today', '今日'],
    ['(Hari Ini)', '(Today)', '（今日）'],
    ['Riwayat', 'History', '履歴'],
    ['Riwayat Pembayaran', 'Payment History', '支払い履歴'],
    ['Jangan tampilkan lagi', 'Do not show again', '次回から表示しない'],

    // --- Loading & Processing ---
    ['Memproses...', 'Processing...', '処理中...'],
    ['Mohon tunggu sebentar, jangan tutup halaman ini.', 'Please wait, do not close this page.', 'しばらくお待ちください。画面を閉じないでください。'],
    ['Memuat data keuangan...', 'Loading financial data...', '財務データを読み込み中...'],
    ['Sedang mendownload...', 'Downloading...', 'ダウンロード中...'],
    ['Sedang menganalisa keuangan...', 'Analyzing your finances...', '財務状況を分析中...'],
    ['AI • Menghitung...', 'AI • Calculating...', 'AI・計算中...'],
    ['Menghitung', 'Calculating', '計算中'],
    ['Membatalkan pengajuan...', 'Canceling request...', '申請を取り消し中...'],
    ['Membuat kode invite...', 'Generating invite code...', '招待コードを生成中...'],
    ['Memperbarui status...', 'Updating status...', 'ステータスを更新中...'],
    ['Memperbarui status user...', 'Updating user status...', 'ユーザーステータスを更新中...'],
    ['Memproses konfirmasi...', 'Processing confirmation...', '確認を処理中...'],
    ['Memuat data Admin...', 'Loading admin data...', '管理データを読み込み中...'],
    ['Menghapus anggaran...', 'Deleting budget...', '予算を削除中...'],
    ['Menghapus data master...', 'Deleting master data...', 'マスターデータを削除中...'],
    ['Menghapus dokumen...', 'Deleting document...', '書類を削除中...'],
    ['Menghapus dompet...', 'Deleting wallet...', '財布を削除中...'],
    ['Menghapus foto profil...', 'Deleting profile photo...', 'プロフィール写真を削除中...'],
    ['Menghapus kode unused...', 'Deleting unused codes...', '未使用コードを削除中...'],
    ['Menghapus kode...', 'Deleting code...', 'コードを削除中...'],
    ['Menghapus langganan...', 'Deleting subscription...', '定期支払いを削除中...'],
    ['Menghapus target...', 'Deleting goal...', '目標を削除中...'],
    ['Menghapus transaksi...', 'Deleting transaction...', '取引を削除中...'],
    ['Menghapus user...', 'Deleting user...', 'ユーザーを削除中...'],
    ['Mengirim permintaan keluar...', 'Sending leave request...', '退出リクエストを送信中...'],
    ['Mengubah paket user...', 'Changing user plan...', 'ユーザープランを変更中...'],
    ['Mengubah status lisensi...', 'Updating license status...', 'ライセンス状態を更新中...'],
    ['Mengunggah foto profil...', 'Uploading profile photo...', 'プロフィール写真をアップロード中...'],
    ['Menyimpan folder Google Drive Admin...', 'Saving admin Google Drive folder...', '管理者Googleドライブフォルダを保存中...'],
    ['Mereset data akun...', 'Resetting account data...', 'アカウントデータを初期化中...'],
    ['Menyiapkan pembaruan aplikasi...', 'Preparing app update...', 'アプリ更新を準備中...'],
    ['Memeriksa dokumen pembaruan...', 'Checking release notes...', '更新内容を確認中...'],
    ['Membuka & memindai catatan rilis terbaru', 'Opening & scanning latest release notes', '最新のリリースノートを確認中'],
    ['Mencatat Pemasukan...', 'Recording Income...', '収入を記録中...'],
    ['Mencatat Pengeluaran...', 'Recording Expense...', '支出を記録中...'],
    ['Memproses Transfer...', 'Processing Transfer...', '振替を処理中...'],
    ['Memperbarui saldo dan catatan transaksi.', 'Updating balance and transaction log.', '残高と取引履歴を更新しています。'],

    // --- Dashboard & KPIs ---
    ['Saldo total', 'Total balance', '合計残高'],
    ['Total Saldo', 'Total Balance', '合計残高'],
    ['Pemasukan Bulan Ini', 'Monthly Income', '今月の収入'],
    ['Pengeluaran Bulan Ini', 'Monthly Expense', '今月の支出'],
    ['Arus Kas Bersih', 'Net Cashflow', '純キャッシュフロー'],
    ['Arus Kas', 'Cashflow', 'キャッシュフロー'],
    ['Aman Belanja Hari Ini', 'Safe to Spend Today', '本日の利用可能目安'],
    ['Dihitung otomatis oleh AI', 'Calculated automatically by AI', 'AIにより自動計算'],
    ['Berdasarkan rata-rata pengeluaran', 'Based on average spending', '平均支出に基づく'],
    ['Berdasarkan sisa budget & siklus', 'Based on remaining budget & cycle', '残予算と周期に基づく'],
    ['Estimasi wajar 30 hari', '30-day fair estimate', '30日間の適正見積もり'],
    ['Hitung ulang AI', 'Recalculate AI', 'AI再計算'],
    ['Hitung batas aman belanja harian yang realistis (bukan membagi seluruh tabungan dengan sisa hari).', 'Calculates a realistic daily spending limit (instead of dividing all savings by remaining days).', '全貯蓄を残日数で割るのではなく、現実的な1日の支出上限を算出します。'],
    ['Transaksi Terbaru', 'Recent Transactions', '最近の取引'],
    ['Lihat Semua', 'View All', 'すべて表示'],
    ['Ringkasan Kas', 'Cash Summary', '収支サマリー'],
    ['Ringkasan Keuangan', 'Financial Summary', '財務サマリー'],
    ['Rincian Bulan Ini', 'This Month Breakdown', '今月の内訳'],
    ['Saham & Investasi', 'Stocks & Investments', '株式・投資'],
    ['Saham IDX', 'IDX Stocks', 'インドネシア株 (IDX)'],
    ['Saham Luar (US)', 'Global Stocks (US)', '米国株 (US)'],
    ['Skor Kesehatan Keuangan', 'Financial Health Score', '財務健全性スコア'],
    ['Dana Darurat', 'Emergency Fund', '緊急資金'],
    ['Rasio Utang', 'Debt Ratio', '負債比率'],
    ['Grafik Arus Kas', 'Cashflow Chart', '収支グラフ'],
    ['Distribusi Pengeluaran', 'Expense Breakdown', '支出内訳'],
    ['Pengeluaran per Kategori', 'Spending by Category', 'カテゴリ別支出'],
    ['Tidak ada transaksi', 'No transactions yet', '取引がありません'],
    ['Belum ada transaksi tercatat.', 'No transactions recorded yet.', 'まだ取引が記録されていません。'],
    ['Hemat', 'Saved', '貯蓄'],
    ['Sembunyikan / Tampilkan Saldo', 'Hide / Show Balance', '残高を表示 / 非表示'],
    ['Clown lagi ngecek pemasukan, pengeluaran & pos paling boros', 'Clown is checking your income, expenses & biggest leaks', 'Clownが収支と無駄遣いを確認中です'],
    ['Audit jujur & pedas oleh AI', 'Honest & candid AI audit', 'AIによる率直な監査'],

    // --- Notifications Popover & Dynamic Island ---
    ['Notifikasi & Pengingat', 'Notifications & Reminders', '通知・リマインダー'],
    ['Notifikasi', 'Notifications', '通知'],
    ['Notifikasi HP', 'Phone Notifications', 'プッシュ通知'],
    ['Semua aman terkendali', 'All clear & on track', 'すべて順調です'],
    ['Semua sudah dibaca', 'All caught up', 'すべて既読です'],
    ['Tandai semua dibaca', 'Mark all read', 'すべて既読'],
    ['Tandai dibaca', 'Mark read', '既読'],
    ['Baca Semua', 'Mark All Read', 'すべて既読'],
    ['Dibaca', 'Read', '既読'],
    ['Tidak ada notifikasi atau tagihan mendesak saat ini.', 'No urgent notifications or bills right now.', '現在、緊急の通知や請求はありません。'],
    ['Buka Tagihan & Langganan', 'Open Bills & Subscriptions', '請求・定期支払いを開く'],
    ['Aktifkan Notifikasi', 'Enable Notifications', '通知を有効化'],
    ['Aktifkan Notif HP', 'Enable Push Notifications', 'プッシュ通知を有効化'],
    ['Aktifkan Notifikasi HP', 'Enable Push Notifications', 'プッシュ通知を有効化'],
    ['Izin Notifikasi', 'Notification Permission', '通知の許可'],
    ['Notifikasi Aktif', 'Notifications Enabled', '通知オン'],
    ['Notifikasi Ditolak', 'Notifications Blocked', '通知拒否'],
    ['Notifikasi Web Push', 'Web Push Notifications', 'Webプッシュ通知'],
    ['Aktif (Web Push siap)', 'Active (Web Push ready)', '有効（Webプッシュ準備完了）'],
    ['Belum aktif', 'Not enabled yet', '未設定'],
    ['Pemasukan Masuk', 'Income Received', '収入を記録しました'],
    ['Pemasukan Masuk (Diperbarui)', 'Income Received (Updated)', '収入を更新しました'],
    ['Pemasukan Tercatat', 'Income Recorded', '収入を記録しました'],
    ['Pemasukan Tercatat (Diperbarui)', 'Income Recorded (Updated)', '収入を更新しました'],
    ['Pengeluaran Tercatat', 'Expense Recorded', '支出を記録しました'],
    ['Pengeluaran Tercatat (Diperbarui)', 'Expense Recorded (Updated)', '支出を更新しました'],
    ['Transfer Dompet', 'Wallet Transfer', '財布間振替'],
    ['Transfer Dompet (Diperbarui)', 'Wallet Transfer (Updated)', '振替を更新しました'],
    ['Transfer Tercatat', 'Transfer Recorded', '振替を記録しました'],
    ['Transfer Tercatat (Diperbarui)', 'Transfer Recorded (Updated)', '振替を更新しました'],
    ['Talangan Dicatat', 'Advance Recorded', '立替を記録しました'],
    ['Talangan Dicatat (Diperbarui)', 'Advance Recorded (Updated)', '立替を更新しました'],
    ['Cicilan Hutang Dibayar', 'Installment Paid', '分割払いを支払いました'],
    ['Talangan Sudah Diganti', 'Advance Repaid', '立替金が返済されました'],
    ['Transaksi Mirip Terdeteksi', 'Similar Transaction Detected', '類似取引を検出'],

    // --- Quick Add, Filters & Categories ---
    ['Catat', 'Record', '記録'],
    ['+ Catat', '+ Record', '+ 記録'],
    ['+ Catat Talangan', '+ Add Advance', '+ 立替を記録'],
    ['+ Dompet', '+ Wallet', '+ 財布'],
    ['+ Tagihan', '+ Bill', '+ 請求'],
    ['Catat Transaksi', 'Add Transaction', '取引を記録'],
    ['Tambah Transaksi', 'Add Transaction', '取引を追加'],
    ['Edit Transaksi', 'Edit Transaction', '取引を編集'],
    ['Simpan Transaksi', 'Save Transaction', '取引を保存'],
    ['Scan Struk AI', 'Scan Receipt AI', 'AIレシート読取'],
    ['Scan Struk', 'Scan Receipt', 'レシート読取'],
    ['Pemasukan', 'Income', '収入'],
    ['Pengeluaran', 'Expense', '支出'],
    ['Transfer', 'Transfer', '振替'],
    ['Transfer Antar Dompet', 'Transfer Between Wallets', '財布間の振替'],
    ['Semua', 'All', 'すべて'],
    ['Semua Status', 'All Statuses', 'すべての状態'],
    ['Masuk', 'In', '入金'],
    ['Keluar', 'Out', '出金'],
    ['Lunas', 'Paid', '支払済'],
    ['Belum Lunas', 'Unpaid', '未払い'],
    ['Pending', 'Pending', '保留中'],
    ['Active', 'Active', '有効'],
    ['In-Active', 'Inactive', '無効'],
    ['Talangan', 'Advance / Receivable', '立替金'],
    ['Talangin', 'Advance', '立替'],
    ['Pengembalian Talangan', 'Advance Repayment', '立替返済'],
    ['Talangan & Hutang', 'Advances & Debts', '立替・借入'],
    ['Talangan & Piutang Teman', 'Friends Advances & Receivables', '友人への立替・債権'],
    ['Talangan / Piutang Teman', 'Advance / Receivable', '立替・債権'],
    ['Talangan Belum Diganti', 'Unpaid Advances', '未返済の立替'],
    ['Riwayat Talangan & Pengembalian', 'Advance & Repayment History', '立替・返済履歴'],
    ['Catat uang yang dipinjamkan ke teman tanpa mencemari pengeluaran pribadi.', 'Track money lent to friends without affecting personal expenses.', '個人支出に混ぜず、友人への立替金を記録できます。'],
    ['Semua Tipe', 'All Types', 'すべての種別'],
    ['Semua Kategori', 'All Categories', 'すべてのカテゴリ'],
    ['Semua Dompet', 'All Wallets', 'すべての財布'],
    ['Cari transaksi...', 'Search transactions...', '取引を検索...'],
    ['Cari judul, kategori, atau dompet...', 'Search title, category, or wallet...', 'タイトル・カテゴリ・財布で検索...'],
    ['Filter', 'Filter', 'フィルター'],
    ['Reset Filter', 'Reset Filter', 'フィルター解除'],
    ['Kategori Pengeluaran', 'Expense Category', '支出カテゴリ'],
    ['Kategori Sumber Dana', 'Funding Category', '資金カテゴリ'],
    ['Makan & Minum', 'Food & Drinks', '食費・飲料'],
    ['Belanja Harian', 'Daily Shopping', '日用品・買い物'],
    ['Transportasi & BBM', 'Transport & Fuel', '交通・燃料'],
    ['Tagihan & Utilitas', 'Bills & Utilities', '光熱費・請求'],
    ['Hiburan', 'Entertainment', '娯楽'],
    ['Kesehatan', 'Health', '医療・健康'],
    ['Gaji & Pendapatan', 'Salary & Income', '給与・収入'],
    ['Bonus & Hadiah', 'Bonus & Gifts', '賞与・ギフト'],
    ['Sosial / Hibah', 'Social / Charity', '交際費・寄付'],
    ['Tabungan & Investasi', 'Savings & Investments', '貯蓄・投資'],
    ['Lain-Lain', 'Miscellaneous', 'その他'],
    ['Lainnya', 'Others', 'その他'],
    ['Metode Pembayaran', 'Payment Method', '支払方法'],
    ['Cara Bayar', 'Payment Method', '支払方法'],
    ['Cash / Tunai', 'Cash', '現金'],
    ['Cash (Tunai)', 'Cash', '現金'],
    ['Bank / E-Wallet', 'Bank / E-Wallet', '銀行 / 電子マネー'],
    ['Bank / Dompet', 'Bank / Wallet', '銀行 / 財布'],
    ['Kwitansi', 'Receipt', '領収書'],
    ['Bukti Kwitansi / Struk', 'Receipt Proof', '領収書・レシート'],
    ['Foto Struk / Bukti Kwitansi (Opsional)', 'Receipt Photo (Optional)', 'レシート写真（任意）'],
    ['Bukti Pembayaran (Opsional)', 'Payment Proof (Optional)', '支払証明（任意）'],
    ['Foto / File Dokumentasi', 'Documentation Photo / File', '書類写真・ファイル'],
    ['Upload Kwitansi / Dokumentasi', 'Upload Receipt / Document', '領収書・書類アップロード'],
    ['Dokumentasi Keuangan / Laporan', 'Financial Docs / Reports', '財務書類・レポート'],
    ['Tautkan ke Transaksi (Opsional)', 'Link to Transaction (Optional)', '取引に紐付け（任意）'],
    ['-- Tidak ditautkan --', '-- Not linked --', '-- 紐付けなし --'],

    // --- Wallets, Plans, Goals, Debts, Family ---
    ['Tambah Dompet', 'Add Wallet', '財布を追加'],
    ['Simpan Dompet', 'Save Wallet', '財布を保存'],
    ['Dompet Utama', 'Primary Wallet', 'メイン財布'],
    ['Dompet Default', 'Default Wallet', 'デフォルト財布'],
    ['Dompet Penyimpan', 'Storage Wallet', '保管先財布'],
    ['Dompet Tujuan', 'Destination Wallet', '振替先財布'],
    ['Dompet Bersama', 'Shared Wallet', '共有財布'],
    ['Nama Dompet Bersama', 'Shared Wallet Name', '共有財布名'],
    ['Nama Label Dompet', 'Wallet Label', '財布名'],
    ['Saldo Awal (Rp)', 'Initial Balance (Rp)', '初期残高 (Rp)'],
    ['No. Rekening / ID (Opsional)', 'Account No. / ID (Optional)', '口座番号・ID（任意）'],
    ['Masuk ke Dompet', 'Deposit to Wallet', '財布へ入金'],
    ['Set Utama', 'Set Primary', 'メインに設定'],
    ['Utama', 'Primary', 'メイン'],
    ['UTAMA', 'PRIMARY', 'メイン'],
    ['Anggaran', 'Budgets', '予算'],
    ['Atur Anggaran', 'Set Budget', '予算設定'],
    ['Anggaran Bulanan', 'Monthly Budgets', '月間予算'],
    ['Tambah Anggaran', 'Add Budget', '予算を追加'],
    ['Simpan Anggaran', 'Save Budget', '予算を保存'],
    ['Batas Anggaran (Rp)', 'Budget Limit (Rp)', '予算上限 (Rp)'],
    ['Tabungan', 'Savings', '貯蓄'],
    ['Target Tabungan', 'Savings Goals', '貯蓄目標'],
    ['Target', 'Goals', '目標'],
    ['Nama Target', 'Goal Name', '目標名'],
    ['Nominal Target (Rp)', 'Target Amount (Rp)', '目標金額 (Rp)'],
    ['Saldo Terkumpul (Rp)', 'Collected Amount (Rp)', '積立済金額 (Rp)'],
    ['Nominal Setoran (Rp)', 'Deposit Amount (Rp)', '入金額 (Rp)'],
    ['Tambah Target Tabungan', 'Add Savings Goal', '貯蓄目標を追加'],
    ['Simpan Target', 'Save Goal', '目標を保存'],
    ['Setor Tabungan', 'Deposit Savings', '貯蓄を入金'],
    ['Tambah Setoran', 'Add Deposit', '入金を追加入力'],
    ['Tagihan & Langganan', 'Bills & Subscriptions', '請求・定期支払い'],
    ['Tagihan', 'Bills', '請求'],
    ['Nama Tagihan', 'Bill Name', '請求名'],
    ['Nama Tagihan / Rutin', 'Bill / Recurring Name', '請求・定期名'],
    ['Total Tagihan (Rp)', 'Total Bill (Rp)', '請求総額 (Rp)'],
    ['Tagihan Keluarga (Bulan Ini)', 'Family Bills (This Month)', '家族の請求（今月）'],
    ['Langganan', 'Subscriptions', '定期支払い'],
    ['Langganan Bersama', 'Shared Subscriptions', '共同サブスク'],
    ['Nama Langganan / Tagihan', 'Subscription / Bill Name', 'サブスク・請求名'],
    ['Buat Langganan Bersama', 'Create Shared Subscription', '共同サブスクを作成'],
    ['Gabung Langganan (Kode 6 Digit)', 'Join Subscription (6-Digit Code)', 'コードで参加（6桁）'],
    ['Gabung Tagihan', 'Join Bill', '請求に参加'],
    ['Simpan Langganan', 'Save Subscription', 'サブスクを保存'],
    ['Setor Cicilan Langganan', 'Pay Subscription Share', '共同サブスクを支払う'],
    ['Hutang & Piutang', 'Debts & Receivables', '借入・債権'],
    ['Hutang', 'Debts', '借入'],
    ['Piutang', 'Receivables', '債権'],
    ['Cicilan', 'Installments', '分割払い'],
    ['Detail Cicilan', 'Installment Details', '分割払い詳細'],
    ['Nominal Cicilan (Rp)', 'Installment Amount (Rp)', '分割金額 (Rp)'],
    ['Kirim Cicilan', 'Submit Installment', '支払いを記録'],
    ['Nominal Dikembalikan (Rp)', 'Repaid Amount (Rp)', '返済額 (Rp)'],
    ['Simpan Pengembalian', 'Save Repayment', '返済を保存'],
    ['Catat Hutang / Cicilan', 'Add Debt / Installment', '借入・分割を記録'],
    ['Ubah Hutang / Cicilan', 'Edit Debt / Installment', '借入・分割を編集'],
    ['Kartu Kredit', 'Credit Card', 'クレジットカード'],
    ['Kredit Kendaraan', 'Vehicle Loan', '自動車ローン'],
    ['Pinjaman Pribadi', 'Personal Loan', '個人ローン'],
    ['Transaksi Berulang', 'Recurring Transactions', '定期取引'],
    ['Tambah Pengingat Rutin', 'Add Recurring Reminder', '定期リマインダーを追加'],
    ['Simpan Pengingat', 'Save Reminder', 'リマインダーを保存'],
    ['Tanpa tgl rutin', 'No recurring date', '定期日なし'],
    ['Jatuh Tempo (Opsional)', 'Due Date (Optional)', '期日（任意）'],
    ['Tgl Jatuh Tempo', 'Due Date', '期日'],
    ['Tanggal Jatuh Tempo (Tiap Bulan)', 'Due Day (Monthly)', '毎月の支払日'],
    ['Tanggal Kirim Otomatis (Tiap Bulan)', 'Auto-Send Day (Monthly)', '毎月の自動送信日'],
    ['Tanggal Mulai', 'Start Date', '開始日'],
    ['Tanggal Akhir', 'End Date', '終了日'],
    ['Tanggal Target', 'Target Date', '目標日'],
    ['Akhir Bulan (Tgl 28-31)', 'End of Month (Day 28-31)', '月末（28〜31日）'],
    ['Patungan', 'Shared Split', '割り勘'],
    ['Tabungan Bersama', 'Shared Goals', '共同貯蓄'],
    ['Transaksi Keluarga', 'Family Transactions', '家族の取引'],
    ['Nama Grup', 'Group Name', 'グループ名'],
    ['Ubah Nama Grup Keluarga', 'Rename Family Group', '家族グループ名を変更'],
    ['Kode Invite (6 Digit)', 'Invite Code (6 Digits)', '招待コード（6桁）'],
    ['Tambah Aset', 'Add Asset', '資産を追加'],
    ['Simpan Aset', 'Save Asset', '資産を保存'],
    ['Nama Aset (Opsional)', 'Asset Name (Optional)', '資産名（任意）'],
    ['Kode Ticker', 'Ticker Symbol', 'ティッカー'],
    ['Total Modal Beli (USD)', 'Total Buy Cost (USD)', '購入元本合計 (USD)'],
    ['Jenis Dokumen', 'Document Type', '書類種別'],
    ['Judul Dokumen', 'Document Title', '書類タイトル'],
    ['Nama Teman (Yang Ditalangi)', "Friend's Name", '相手の名前'],

    // --- Settings, Profile, PWA & Updates ---
    ['Akun & Keamanan', 'Account & Security', 'アカウントとセキュリティ'],
    ['Profil, password, lisensi, biometrik & referral', 'Profile, password, license, biometrics & referral', 'プロフィール、パスワード、ライセンス、生体認証、紹介'],
    ['Preferensi Keuangan', 'Financial Preferences', '財務設定'],
    ['Siklus tanggal gajian, mata uang & tampilan', 'Payday cycle, currency & display', '給料日サイクル・通貨・表示設定'],
    ['Aplikasi & Notifikasi', 'App & Notifications', 'アプリと通知'],
    ['Izin kamera, notifikasi Web Push, versi & beta', 'Camera permission, Web Push, version & beta', 'カメラ許可・Webプッシュ・バージョン・ベータ'],
    ['Data & Bantuan', 'Data & Help', 'データとヘルプ'],
    ['Backup, ekspor laporan & reset akun', 'Backup, export reports & reset account', 'バックアップ・出力・アカウント初期化'],
    ['Ringkasan, Excel & PDF', 'Summary, Excel & PDF', '概要・Excel・PDF'],
    ['Setup & Management', 'Setup & Management', '設定・管理'],
    ['Profil Akun', 'Account Profile', 'プロフィール'],
    ['Foto Profil', 'Profile Photo', 'プロフィール写真'],
    ['Upload Foto', 'Upload Photo', '写真アップロード'],
    ['Hapus Foto', 'Delete Photo', '写真を削除'],
    ['Nama Lengkap', 'Full Name', '氏名'],
    ['Pengguna', 'User', 'ユーザー'],
    ['Simpan Profil', 'Save Profile', 'プロフィール保存'],
    ['Simpan Folder Drive', 'Save Drive Folder', 'ドライブフォルダを保存'],
    ['Tanggal Awal Bulan', 'Month Start Day', '月次開始日'],
    ['Tanggal Awal Bulan (Siklus Gajian)', 'Month Start Day (Payday Cycle)', '月次開始日（給料日）'],
    ['Bahasa Aplikasi', 'App Language', 'アプリ言語'],
    ['Bahasa', 'Language', '言語'],
    ['Backup & Reset', 'Backup & Reset', 'バックアップと初期化'],
    ['Reset Data', 'Reset Data', 'データ初期化'],
    ['Ganti Password', 'Change Password', 'パスワード変更'],
    ['Password Akun', 'Account Password', 'アカウントパスワード'],
    ['Password Lama', 'Current Password', '現在のパスワード'],
    ['Password Baru', 'New Password', '新しいパスワード'],
    ['Simpan Password Baru', 'Save New Password', '新しいパスワードを保存'],
    ['Lisensi', 'License', 'ライセンス'],
    ['Kode Lisensi', 'License Code', 'ライセンスコード'],
    ['Kode Lisensi Baru', 'New License Code', '新しいライセンスコード'],
    ['Paket Lisensi', 'License Plan', 'ライセンスプラン'],
    ['Paket', 'Plan', 'プラン'],
    ['Aktivasi Lisensi', 'Activate License', 'ライセンス有効化'],
    ['Aktivasi & Buka Akun', 'Activate & Unlock Account', '有効化してロック解除'],
    ['Upgrade / Perpanjang Lisensi', 'Upgrade / Renew License', 'アップグレード・更新'],
    ['Peringatan Masa Aktif Paket', 'Plan Expiry Warning', 'プラン期限の警告'],
    ['Program Referral', 'Referral Program', '紹介プログラム'],
    ['Kode Referral (Opsional)', 'Referral Code (Optional)', '紹介コード（任意）'],
    ['Program Beta', 'Beta Program', 'ベータプログラム'],
    ['Versi Aplikasi', 'App Version', 'アプリバージョン'],
    ['Versi terbaru terpasang', 'Latest version installed', '最新バージョンがインストール済'],
    ['Update Aplikasi Tersedia', 'App Update Available', 'アップデートがあります'],
    ['Info Pembaruan Versi', 'Version Update Info', 'バージョン更新情報'],
    ['Update Sekarang', 'Update Now', '今すぐ更新'],
    ['Cek Pembaruan', 'Check for Updates', '更新を確認'],
    ['Pasang di Layar Utama', 'Install on Home Screen', 'ホーム画面に追加'],
    ['Tambah ke Layar Utama', 'Add to Home Screen', 'ホーム画面に追加'],
    ['Pasang Sekarang', 'Install Now', '今すぐ追加'],
    ['Akses lebih cepat & layar penuh seperti aplikasi', 'Faster access & full-screen app experience', '高速アクセス＆全画面アプリ体験'],
    ['Aktifkan Biometrik Perangkat', 'Enable Device Biometrics', '端末の生体認証を有効化'],
    ['Belum terdaftar di perangkat ini', 'Not registered on this device', 'この端末では未登録'],
    ['Aplikasi Terkunci', 'App Locked', 'アプリはロック中'],
    ['Buka dengan Face ID / Sidik Jari', 'Unlock with Face ID / Touch ID', 'Face ID / 指紋認証で解除'],
    ['Masuk dengan Password', 'Sign In with Password', 'パスワードでログイン'],
    ['Sensor Gerak / Gyro', 'Motion Sensor / Gyro', 'モーションセンサー / ジャイロ'],
    ['Sinkronkan', 'Sync', '同期'],
    ['Sinkronisasi', 'Sync', '同期'],
    ['Online', 'Online', 'オンライン'],
    ['Offline', 'Offline', 'オフライン'],
    ['Mode Lokal', 'Local Mode', 'ローカルモード'],
    ['Kendala Teknis / Bug Aplikasi', 'Technical Issue / App Bug', '不具合・バグ報告'],
    ['Pertanyaan Fitur Lainnya', 'Other Feature Questions', 'その他の質問'],
    ['Kirim pesan atau lapor kendala', 'Send a message or report an issue', 'メッセージ送信・不具合報告'],
    ['Perpanjang / Beli via Telegram', 'Renew / Buy via Telegram', 'Telegramで更新・購入'],
    ['Cara Pembelian & Aktivasi', 'How to Buy & Activate', '購入と有効化の方法'],

    // --- Auth & Pricing ---
    ['Catat arus kas, anggaran & arsip bukti kwitansi secara aman.', 'Track cashflow, budgets & receipt archives securely.', 'キャッシュフロー、予算、領収書アーカイブを安全に管理。'],
    ['Pantau arus kas, saldo dompet, dan bukti kwitansi Anda.', 'Monitor cashflow, wallet balances, and receipt proofs.', '収支、財布残高、領収書を一括管理。'],
    ['Masuk', 'Sign In', 'ログイン'],
    ['Daftar Akun', 'Create Account', '新規登録'],
    ['Buat Akun Baru', 'Create New Account', '新規アカウント作成'],
    ['Lupa Password', 'Forgot Password', 'パスワード再設定'],
    ['Lupa Password?', 'Forgot Password?', 'パスワードをお忘れですか？'],
    ['Reset Password', 'Reset Password', 'パスワード再設定'],
    ['Kirim Kode OTP', 'Send OTP Code', 'OTPを送信'],
    ['Kirim Ulang OTP', 'Resend OTP', 'OTPを再送信'],
    ['Kirim OTP & Mulai Trial 7 Hari', 'Send OTP & Start 7-Day Trial', 'OTP送信して7日間トライアル開始'],
    ['Kode OTP (6 Digit)', 'OTP Code (6 Digits)', 'OTPコード（6桁）'],
    ['Kode OTP Email', 'Email OTP Code', 'メールOTPコード'],
    ['Masuk ke Dashboard', 'Sign In to Dashboard', 'ダッシュボードへ'],
    ['Masuk dengan Face ID / Sidik Jari', 'Sign In with Face ID / Touch ID', 'Face ID / 指紋認証でログイン'],
    ['Trial 7 Hari (Medium)', '7-Day Trial (Medium)', '7日間トライアル (Medium)'],
    ['Pakai Kode Lisensi', 'Use License Code', 'ライセンスコードを使う'],
    ['Minimal 6 karakter', 'Minimum 6 characters', '6文字以上'],
    ['Email', 'Email', 'メールアドレス'],
    ['Email Akun', 'Account Email', 'アカウントメール'],
    ['Email Terdaftar', 'Registered Email', '登録メール'],
    ['Password', 'Password', 'パスワード'],
    ['Mata Uang', 'Currency', '通貨'],
    ['Beli via Telegram', 'Buy via Telegram', 'Telegramで購入'],
    ['Pilih Paket', 'Choose a Plan', 'プランを選択'],
    ['Paket Small', 'Small Plan', 'Smallプラン'],
    ['Paket Medium', 'Medium Plan', 'Mediumプラン'],
    ['Paket Extra', 'Extra Plan', 'Extraプラン'],
    ['Paket Family', 'Family Plan', 'Familyプラン'],
    ['POPULER', 'POPULAR', '人気'],
    ['LENGKAP', 'COMPLETE', '完全版'],
    ['KELUARGA', 'FAMILY', '家族向け'],
    ['9 + 3 Bulan (12 Bulan)', '9 + 3 Months (12 Months)', '9 + 3ヶ月 (12ヶ月)'],
    ['12 + 3 Bulan (15 Bulan)', '12 + 3 Months (15 Months)', '12 + 3ヶ月 (15ヶ月)'],
    ['12 + 6 Bulan (18 Bulan)', '12 + 6 Months (18 Months)', '12 + 6ヶ月 (18ヶ月)'],
    ['12 + 6 Bulan (18 Bulan) • Maks 5 User', '12 + 6 Months (18 Months) • Up to 5 Users', '12 + 6ヶ月 (18ヶ月) • 最大5名'],
    ['Semua fitur Paket Small', 'Everything in Small Plan', 'Smallプランの全機能'],
    ['Semua fitur Paket Medium', 'Everything in Medium Plan', 'Mediumプランの全機能'],
    ['Semua fitur lengkap Paket Extra di Mode Pribadi', 'All Extra Plan features in Personal Mode', '個人モードでExtraの全機能を利用可能'],
    ['Tampilan v6 Modern (Mode Terang & Gelap + Motif Batik)', 'Modern v6 UI (Light & Dark + Batik Motif)', 'モダンv6デザイン（ライト＆ダーク＋バティック模様）'],
    ['Ringkasan Saldo Total & Arus Kas (Kartu Pemasukan/Pengeluaran Berwarna)', 'Total Balance & Cashflow Summary (Colored KPI Cards)', '合計残高＆収支サマリー（カラーKPIカード）'],
    ['Catat Pemasukan, Pengeluaran, Transfer & Filter Mutasi', 'Track Income, Expenses, Transfers & Activity Filters', '収入・支出・振替の記録と履歴フィルター'],
    ['Dompet Tumpuk Interaktif (Pilih Dompet Utama & Pisah Saldo Investasi RDPU)', 'Interactive Stacked Wallets (Primary Pick & Separate RDPU)', '重ねカード財布（メイン選択＆投資残高分離）'],
    ['Sembunyikan / Tampilkan Saldo Animasi Per Angka', 'Per-Digit Animated Hide / Show Balance', '1桁ずつの残高表示・非表示アニメーション'],
    ['Program Referral & Lupa Password OTP Email', 'Referral Program & Email OTP Password Reset', '紹介プログラム＆メールOTPパスワード再設定'],
    ['Aman Belanja Hari Ini (Otomatis sesuai Tanggal Awal Bulan)', 'Daily Safe-to-Spend (Synced to Billing Start Day)', '本日の利用可能目安（開始日連動）'],
    ['Mode Offline-First + Cache Thumbnail Instan', 'Offline-First Mode + Instant Thumbnail Cache', 'オフライン優先＋サムネイル高速キャッシュ'],
    ['Kunci & Masuk Cepat dengan Face ID / Sidik Jari', 'Quick Unlock with Face ID / Touch ID', 'Face ID / 指紋認証で高速ロック解除'],
    ['Anggaran Bulanan, Target Tabungan & Pengingat Tagihan', 'Monthly Budgets, Savings Goals & Bill Reminders', '月間予算・貯蓄目標・請求リマインダー'],
    ['Simpan Lampiran Struk ke Google Drive & Ekspor Laporan Excel/PDF', 'Save Receipts to Google Drive & Export Excel/PDF Reports', 'Googleドライブ保存＆Excel/PDF出力'],
    ['Foto Profil Tersinkron di Semua Perangkat', 'Profile Photo Synced Across All Devices', '全端末でプロフィール写真を同期'],
    ['Notifikasi HP (Web Push) & Dynamic Island', 'Push Notifications (Web Push) & Dynamic Island', 'プッシュ通知（Web Push）＆Dynamic Island'],
    ['Patungan / Langganan Bersama (Undang 1 teman)', 'Shared Subscriptions & Splits (Invite 1 friend)', '共同サブスク・割り勘（1名招待）'],
    ['Asisten Keuangan AI Clown (GPT-6 Luna) + Scan Struk Kamera Langsung', 'AI Clown Assistant (GPT-6 Luna) + Direct Camera Receipt Scan', 'AI Clown (GPT-6 Luna)＋カメラレシート読取'],
    ['Analisa Portofolio & Grafik Performa Aset Modern (Reksa Dana, Saham & Kripto)', 'Portfolio Analysis & Modern Asset Performance Charts', 'ポートフォリオ分析＆最新資産グラフ'],
    ['Analisa 50 Saham Indonesia, 50 Saham Global & 50 Kripto', 'Analyze 50 IDX Stocks, 50 Global Stocks & 50 Crypto', 'インドネシア株50・米国株50・暗号資産50を分析'],
    ['Skor Kesehatan Keuangan (0–100), Dana Darurat & Rasio Utang', 'Financial Health Score (0–100), Emergency Fund & Debt Ratio', '財務スコア(0-100)・緊急資金・負債比率'],
    ['Multi-Bahasa Lengkap (Indonesia, English, 日本語)', 'Full Multi-Language (Indonesia, English, 日本語)', '完全多言語対応（ID / EN / 日本語）'],
    ['Patungan & Tabungan Bersama (Hingga 10 teman + Notifikasi HP)', 'Shared Splits & Goals (Up to 10 friends + Push Notif)', '共同割り勘・貯蓄（最大10名＋通知）'],
    ['Mode Family (Sinkronisasi Pasutri / Keluarga hingga 5 User)', 'Family Mode (Sync Couple / Family up to 5 Users)', 'ファミリーモード（最大5名同期）'],
    ['Dompet Bersama & Catatan Kas Keluarga Real-time', 'Shared Family Wallets & Real-time Cashbook', '共有財布＆リアルタイム家計簿'],
    ['Tagihan Keluarga Anti Double-Bayar (Status Lunas oleh Siapa)', 'Anti Double-Pay Family Bills (Paid-by Tracking)', '二重払い防止の家族請求（支払者表示）'],
    ['Notifikasi Otomatis ke Anggota saat Tagihan / Transaksi Dicatat', 'Auto Notifications to Members on Bills & Transactions', '請求・取引記録時のメンバー自動通知'],

    // --- Toast, Confirm & Error Messages ---
    ['AI gagal membaca nominal/keterangan transaksi.', 'AI could not read the transaction amount/description.', 'AIが金額・内容を読み取れませんでした。'],
    ['Akun berhasil dibuka kembali!', 'Account unlocked successfully!', 'アカウントのロックを解除しました。'],
    ['Alasan pembatalan wajib diisi.', 'Cancellation reason is required.', 'キャンセル理由を入力してください。'],
    ['Ambil foto atau pilih file terlebih dahulu.', 'Please take a photo or select a file first.', '先に写真を撮影またはファイルを選択してください。'],
    ['Anda akan keluar dari sesi saat ini.', 'You will be logged out of the current session.', '現在のセッションからログアウトします。'],
    ['Anda sedang offline. Perubahan akan disinkronkan saat koneksi kembali.', 'You are offline. Changes will sync when back online.', 'オフラインです。接続復帰後に自動同期されます。'],
    ['Anda yakin ingin mengubah password akun Anda?', 'Are you sure you want to change your account password?', 'パスワードを変更してもよろしいですか？'],
    ['Anggaran dihapus.', 'Budget deleted.', '予算を削除しました。'],
    ['Anggaran disimpan.', 'Budget saved.', '予算を保存しました。'],
    ['Anggaran kategori ini akan dihapus.', 'This category budget will be deleted.', 'このカテゴリの予算を削除します。'],
    ['Aplikasi dibuka.', 'App unlocked.', 'アプリのロックを解除しました。'],
    ['Aset berhasil disimpan.', 'Asset saved successfully.', '資産を保存しました。'],
    ['Aset dihapus.', 'Asset deleted.', '資産を削除しました。'],
    ['Backup Excel lengkap berhasil diunduh.', 'Full Excel backup downloaded successfully.', 'Excelバックアップをダウンロードしました。'],
    ['Belum ada aset atau pantauan untuk diperbarui.', 'No assets or watchlist items to update yet.', '更新対象の資産がありません。'],
    ['Berhasil bergabung ke Grup Keluarga!', 'Successfully joined the Family Group!', 'ファミリーグループに参加しました。'],
    ['Berhasil masuk!', 'Signed in successfully!', 'ログインしました。'],
    ['Biometrik berhasil didaftarkan untuk perangkat ini!', 'Biometrics registered for this device!', 'この端末に生体認証を登録しました。'],
    ['Browser Anda tidak mendukung fitur rekam suara.', 'Your browser does not support voice recording.', 'このブラウザは音声録音に対応していません。'],
    ['Browser ini tidak mendukung notifikasi.', 'This browser does not support notifications.', 'このブラウザは通知に対応していません。'],
    ['Browser tidak mendukung notifikasi.', 'Browser does not support notifications.', 'ブラウザは通知に対応していません。'],
    ['Buat dompet bersama terlebih dahulu.', 'Please create a shared wallet first.', '先に共有財布を作成してください。'],
    ['Catatan dokumen ini akan dihapus dari daftar.', 'This document record will be removed from the list.', 'この書類記録を一覧から削除します。'],
    ['Catatan hutang dihapus.', 'Debt record deleted.', '借入記録を削除しました。'],
    ['Catatan hutang disimpan.', 'Debt record saved.', '借入記録を保存しました。'],
    ['Catatan transaksi keluarga ini akan dihapus.', 'This family transaction will be deleted.', 'この家族取引を削除します。'],
    ['Data diperbarui.', 'Data updated.', 'データを更新しました。'],
    ['Data hutang ini akan dihapus permanen.', 'This debt record will be permanently deleted.', 'この借入記録は完全に削除されます。'],
    ['Dokumen berhasil diperbarui.', 'Document updated successfully.', '書類を更新しました。'],
    ['Dokumen dihapus.', 'Document deleted.', '書類を削除しました。'],
    ['Dompet bersama dihapus.', 'Shared wallet deleted.', '共有財布を削除しました。'],
    ['Dompet bersama ditambahkan.', 'Shared wallet added.', '共有財布を追加しました。'],
    ['Dompet bersama ini akan dihapus permanen.', 'This shared wallet will be permanently deleted.', 'この共有財布は完全に削除されます。'],
    ['Dompet dihapus.', 'Wallet deleted.', '財布を削除しました。'],
    ['Dompet disimpan.', 'Wallet saved.', '財布を保存しました。'],
    ['Dompet ini akan dihapus dari daftar Anda.', 'This wallet will be removed from your list.', 'この財布を一覧から削除します。'],
    ['Dompet tidak dapat dihapus karena masih memiliki saldo.', 'Cannot delete a wallet that still has a balance.', '残高が残っているため削除できません。'],
    ['File Excel berhasil diunduh.', 'Excel file downloaded successfully.', 'Excelファイルをダウンロードしました。'],
    ['Fitur AI dinonaktifkan pada akun demo.', 'AI features are disabled in demo mode.', 'デモアカウントではAI機能は無効です。'],
    ['Fitur Analisa AI Clown tersedia khusus Paket Extra.', 'AI Clown Analysis is exclusive to Extra Plan.', 'AI Clown分析はExtraプラン限定です。'],
    ['Asisten AI Clown tersedia pada paket Extra & Family.', 'AI Clown Assistant is available on Extra & Family plans.', 'AI ClownはExtra・Familyプランで利用できます。'],
    ['Fitur foto profil tersedia untuk paket Medium & Extra.', 'Profile photo is available on Medium & Extra plans.', 'プロフィール写真はMedium・Extraプランで利用できます。'],
    ['Fitur ini tersedia setelah login akun.', 'This feature is available after signing in.', 'この機能はログイン後に利用できます。'],
    ['Fitur kirim email tersedia setelah login akun.', 'Email feature is available after signing in.', 'メール機能はログイン後に利用できます。'],
    ['Fitur rekam suara (Voice) tersedia untuk Paket Medium & Extra.', 'Voice recording is available on Medium & Extra plans.', '音声録音はMedium・Extraプランで利用できます。'],
    ['Foto profil di Google Drive akan dihapus dan kembali ke icon default.', 'Profile photo on Google Drive will be deleted and reset to default icon.', 'Googleドライブ上のプロフィール写真を削除し、初期アイコンに戻します。'],
    ['Foto profil dihapus.', 'Profile photo deleted.', 'プロフィール写真を削除しました。'],
    ['Foto profil diperbarui.', 'Profile photo updated.', 'プロフィール写真を更新しました。'],
    ['Gagal meminta izin sensor gerak.', 'Failed to request motion sensor permission.', 'モーションセンサーの許可要求に失敗しました。'],
    ['Gagal mencatat pembayaran.', 'Failed to record payment.', '支払いの記録に失敗しました。'],
    ['Gagal menghapus hutang.', 'Failed to delete debt record.', '借入記録の削除に失敗しました。'],
    ['Gagal menyimpan hutang.', 'Failed to save debt record.', '借入記録の保存に失敗しました。'],
    ['Grup Keluarga berhasil dibuat!', 'Family Group created successfully!', 'ファミリーグループを作成しました。'],
    ['Hapus Anggaran?', 'Delete Budget?', '予算を削除しますか？'],
    ['Hapus Aset?', 'Delete Asset?', '資産を削除しますか？'],
    ['Hapus Catatan Hutang?', 'Delete Debt Record?', '借入記録を削除しますか？'],
    ['Hapus Dokumen?', 'Delete Document?', '書類を削除しますか？'],
    ['Hapus Dompet Bersama?', 'Delete Shared Wallet?', '共有財布を削除しますか？'],
    ['Hapus Dompet?', 'Delete Wallet?', '財布を削除しますか？'],
    ['Hapus Foto Profil?', 'Delete Profile Photo?', 'プロフィール写真を削除しますか？'],
    ['Hapus Langganan?', 'Delete Subscription?', '定期支払いを削除しますか？'],
    ['Hapus Tagihan Keluarga?', 'Delete Family Bill?', '家族の請求を削除しますか？'],
    ['Hapus Target Tabungan?', 'Delete Savings Goal?', '貯蓄目標を削除しますか？'],
    ['Hapus Transaksi Keluarga?', 'Delete Family Transaction?', '家族の取引を削除しますか？'],
    ['Hapus Transaksi?', 'Delete Transaction?', '取引を削除しますか？'],
    ['Isi ID / Link Folder Google Drive terlebih dahulu di Pengaturan -> Profil Akun sebelum upload file.', 'Set your Google Drive Folder ID / Link in Settings -> Account Profile before uploading files.', 'ファイル送信前に「設定 → プロフィール」でGoogleドライブフォルダを設定してください。'],
    ['Isi ID / Link Folder Google Drive terlebih dahulu di Setup & Management sebelum upload foto profil.', 'Set your Google Drive Folder ID / Link in Setup & Management before uploading a profile photo.', '写真アップロード前に「設定・管理」でGoogleドライブフォルダを設定してください。'],
    ['Isi nama dan nominal tagihan rutin.', 'Please enter the recurring bill name and amount.', '定期請求名と金額を入力してください。'],
    ['Item ini akan dihapus dari daftar Anda.', 'This item will be removed from your list.', 'この項目を一覧から削除します。'],
    ['Izin kamera aktif dan disimpan.', 'Camera permission enabled and saved.', 'カメラ許可を有効化しました。'],
    ['Izin kamera dinonaktifkan untuk aplikasi.', 'Camera permission disabled for this app.', 'カメラ許可を無効化しました。'],
    ['Izin kamera ditolak oleh browser.', 'Camera permission denied by browser.', 'ブラウザによってカメラが拒否されました。'],
    ['Izin notifikasi ditolak browser.', 'Notification permission denied by browser.', 'ブラウザによって通知が拒否されました。'],
    ['Izin sensor gerak (Gyro) aktif dan disimpan.', 'Motion sensor (Gyro) permission enabled and saved.', 'ジャイロ許可を有効化しました。'],
    ['Izin sensor gerak ditolak.', 'Motion sensor permission denied.', 'モーションセンサーが拒否されました。'],
    ['Kamera tidak didukung di browser ini.', 'Camera is not supported in this browser.', 'このブラウザはカメラに対応していません。'],
    ['Keluar Akun?', 'Log Out?', 'ログアウトしますか？'],
    ['Keterangan dan nominal wajib diisi.', 'Description and amount are required.', '説明と金額を入力してください。'],
    ['Kode OTP baru dikirim ke email Anda.', 'A new OTP code has been sent to your email.', '新しいOTPコードをメールに送信しました。'],
    ['Kode OTP dikirim ke email Anda (berlaku 15 menit).', 'OTP code sent to your email (valid for 15 minutes).', 'OTPコードをメール送信しました（15分間有効）。'],
    ['Koneksi kembali online.', 'Connection restored (online).', 'オンラインに復帰しました。'],
    ['Koneksi terputus. Mode Offline aktif (antrean sinkron siap).', 'Connection lost. Offline mode active (sync queue ready).', '切断されました。オフラインモードで動作中です。'],
    ['Konfigurasi API disimpan.', 'API configuration saved.', 'API設定を保存しました。'],
    ['Konfirmasi password baru tidak cocok.', 'New password confirmation does not match.', '確認用パスワードが一致しません。'],
    ['Kunci biometrik perangkat dinonaktifkan.', 'Device biometric lock disabled.', '端末の生体認証ロックを無効化しました。'],
    ['Langganan berhasil dihapus.', 'Subscription deleted successfully.', '定期支払いを削除しました。'],
    ['Laporan Excel berhasil diunduh.', 'Excel report downloaded successfully.', 'Excelレポートをダウンロードしました。'],
    ['Laporan PDF berhasil diunduh.', 'PDF report downloaded successfully.', 'PDFレポートをダウンロードしました。'],
    ['Laporan PDF ber-watermark berhasil diunduh.', 'Watermarked PDF report downloaded successfully.', '透かし入りPDFレポートをダウンロードしました。'],
    ['Lengkapi nama, email, dan password minimal 6 karakter.', 'Please complete name, email, and a password of at least 6 characters.', '氏名・メール・6文字以上のパスワードを入力してください。'],
    ['Library Excel belum termuat.', 'Excel library has not loaded yet.', 'Excelライブラリがまだ読み込まれていません。'],
    ['Library PDF belum termuat.', 'PDF library has not loaded yet.', 'PDFライブラリがまだ読み込まれていません。'],
    ['Link Folder Google Drive belum dipasang. Silakan pasang di menu Pengaturan -> Profil Akun terlebih dahulu.', 'Google Drive Folder link is not set yet. Configure it in Settings -> Account Profile first.', 'Googleドライブフォルダが未設定です。先に「設定 → プロフィール」で設定してください。'],
    ['Link referral disalin! Bagikan ke teman Anda.', 'Referral link copied! Share it with your friends.', '紹介リンクをコピーしました。友達に共有しましょう。'],
    ['Masukkan alamat email tujuan yang valid.', 'Please enter a valid recipient email address.', '有効な送信先メールアドレスを入力してください。'],
    ['Masukkan email penerima terlebih dahulu.', 'Please enter the recipient email first.', '先に送信先メールを入力してください。'],
    ['Masukkan kode undangan 6 digit.', 'Please enter the 6-digit invite code.', '6桁の招待コードを入力してください。'],
    ['Mikrofon atau pengenalan suara gagal dimulai.', 'Microphone or speech recognition failed to start.', 'マイクまたは音声認識の開始に失敗しました。'],
    ['Mode Demo Readonly: Daftar paket untuk menyimpan atau mengubah data.', 'Demo Readonly Mode: Choose a plan to save or edit data.', 'デモ閲覧モード：保存・編集するにはプラン登録が必要です。'],
    ['Nama dompet bersama wajib diisi.', 'Shared wallet name is required.', '共有財布名を入力してください。'],
    ['Nama grup keluarga diperbarui.', 'Family group name updated.', '家族グループ名を更新しました。'],
    ['Nama grup keluarga wajib diisi.', 'Family group name is required.', '家族グループ名を入力してください。'],
    ['Nama grup tidak boleh kosong.', 'Group name cannot be empty.', 'グループ名は空にできません。'],
    ['Nama tagihan dan nominal wajib diisi.', 'Bill name and amount are required.', '請求名と金額を入力してください。'],
    ['Nilai pasar portofolio diperbarui.', 'Portfolio market values updated.', 'ポートフォリオ時価を更新しました。'],
    ['Notifikasi Web Push aktif!', 'Web Push notifications enabled!', 'Webプッシュ通知が有効になりました。'],
    ['Notifikasi Web Push dinonaktifkan.', 'Web Push notifications disabled.', 'Webプッシュ通知を無効にしました。'],
    ['Notifikasi HP aktif selama browser terbuka!', 'Notifications active while the browser is open!', 'ブラウザ起動中の通知が有効です。'],
    ['Notifikasi aplikasi dinonaktifkan.', 'App notifications disabled.', 'アプリ通知を無効にしました。'],
    ['Offline: perubahan disimpan ke antrean sinkron.', 'Offline: changes saved to sync queue.', 'オフライン：変更は同期キューに保存されました。'],
    ['Password baru minimal 6 karakter.', 'New password must be at least 6 characters.', '新しいパスワードは6文字以上にしてください。'],
    ['Password berhasil diperbarui.', 'Password updated successfully.', 'パスワードを更新しました。'],
    ['Password berhasil direset! Silakan masuk dengan password baru.', 'Password reset! Please sign in with your new password.', 'パスワードを再設定しました。新しいパスワードでログインしてください。'],
    ['Pembayaran cicilan dicatat.', 'Installment payment recorded.', '分割払いを記録しました。'],
    ['Pengajuan keluar dibatalkan.', 'Leave request canceled.', '退出リクエストを取り消しました。'],
    ['Pengingat rutin disimpan.', 'Recurring reminder saved.', '定期リマインダーを保存しました。'],
    ['Perangkat ini tidak mendukung biometrik WebAuthn.', 'This device does not support WebAuthn biometrics.', 'この端末はWebAuthn生体認証に対応していません。'],
    ['Perbarui Password?', 'Update Password?', 'パスワードを更新しますか？'],
    ['Permintaan keluar dikirim ke anggota.', 'Leave request sent to members.', '退出リクエストをメンバーに送信しました。'],
    ['Pilih dompet asal dan dompet tujuan yang berbeda.', 'Please choose different source and destination wallets.', '振替元と振替先に異なる財布を選択してください。'],
    ['Pilih dompet terlebih dahulu.', 'Please select a wallet first.', '先に財布を選択してください。'],
    ['Reset Semua Data Akun?', 'Reset All Account Data?', '全アカウントデータを初期化しますか？'],
    ['Scan AI hanya mendukung file gambar/foto struk.', 'AI Scan only supports receipt image/photo files.', 'AIスキャンはレシート画像ファイルのみ対応しています。'],
    ['Seluruh data akun berhasil direset (file Drive tetap aman).', 'All account data reset (Drive files remain safe).', '全データを初期化しました（ドライブ上のファイルは安全です）。'],
    ['Seluruh data transaksi, dompet, anggaran, target tabungan, dan catatan dokumen akun ini akan dihapus. File fisik di Google Drive Anda TIDAK akan dihapus.', 'All transactions, wallets, budgets, goals, and document records will be deleted. Physical files in Google Drive will NOT be deleted.', 'すべての取引・財布・予算・目標・書類記録が削除されます。Googleドライブ上の実ファイルは削除されません。'],
    ['Sensor gerak (Gyro) dinonaktifkan.', 'Motion sensor (Gyro) disabled.', 'ジャイロセンサーを無効化しました。'],
    ['Sensor gerak diaktifkan.', 'Motion sensor enabled.', 'ジャイロセンサーを有効化しました。'],
    ['Tagihan ditandai Terbayar & notifikasi dikirim.', 'Bill marked Paid & notification sent.', '請求を支払済にし、通知を送信しました。'],
    ['Tagihan keluarga dihapus.', 'Family bill deleted.', '家族の請求を削除しました。'],
    ['Tagihan keluarga ditambahkan.', 'Family bill added.', '家族の請求を追加しました。'],
    ['Tagihan langganan ini akan dihapus permanen.', 'This subscription bill will be permanently deleted.', 'この定期請求は完全に削除されます。'],
    ['Tagihan rutin keluarga ini akan dihapus.', 'This recurring family bill will be deleted.', 'この家族の定期請求を削除します。'],
    ['Tanggal Akhir tidak boleh lebih awal dari Tanggal Mulai.', 'End Date cannot be earlier than Start Date.', '終了日は開始日以降にしてください。'],
    ['Target tabungan dihapus.', 'Savings goal deleted.', '貯蓄目標を削除しました。'],
    ['Target tabungan disimpan.', 'Savings goal saved.', '貯蓄目標を保存しました。'],
    ['Target tabungan ini akan dihapus.', 'This savings goal will be deleted.', 'この貯蓄目標を削除します。'],
    ['Teks pada foto struk tidak terbaca. Coba foto lebih jelas.', 'Receipt text could not be read. Try taking a clearer photo.', 'レシートの文字を読み取れませんでした。より鮮明に撮影してください。'],
    ['Template transaksi disimpan.', 'Transaction template saved.', '取引テンプレートを保存しました。'],
    ['Tidak ada data transaksi untuk diunduh.', 'No transaction data to download.', 'ダウンロード対象の取引がありません。'],
    ['Transaksi berhasil disimpan.', 'Transaction saved successfully.', '取引を保存しました。'],
    ['Transaksi keluarga dicatat.', 'Family transaction recorded.', '家族の取引を記録しました。'],
    ['Transaksi keluarga dihapus.', 'Family transaction deleted.', '家族の取引を削除しました。'],
    ['Tulis pesan atau lampirkan file terlebih dahulu.', 'Please write a message or attach a file first.', '先にメッセージを入力またはファイルを添付してください。'],
    ['Update ditunda. Anda bisa memperbarui kapan saja di menu Pengaturan.', 'Update postponed. You can update anytime in Settings.', '更新を延期しました。設定からいつでも更新できます。'],
    ['Verifikasi biometrik berhasil!', 'Biometric verification successful!', '生体認証に成功しました。'],

    // --- Missing v6-beta.js & app.js Audit Strings ---
    ['MASUK', 'IN', '入金'],
    ['KELUAR', 'OUT', '出金'],
    ['TRANSFER', 'TRANSFER', '振替'],
    ['TALANGAN', 'ADVANCE', '立替'],
    ['CICILAN', 'INSTALLMENT', '分割'],
    ['LUNAS', 'PAID', '完了'],
    ['Tunai', 'Cash', '現金'],
    ['Tarik Tunai', 'Cash Withdrawal', '現金引出'],
    ['Pemasukan, keluar, transfer', 'Income, expense, transfer', '収入・支出・振替'],
    ['Catat Cepat', 'Quick Add', 'クイック記録'],
    ['Catat Manual', 'Manual Entry', '手動入力'],
    ['Foto nota otomatis terisi', 'Auto-fill from receipt photo', 'レシート写真から自動入力'],
    ['Suara AI', 'AI Voice', 'AI音声'],
    ['Ucapkan transaksi langsung', 'Speak your transaction directly', '音声で直接入力'],
    ['Catat Hutang', 'Add Debt', '借入を記録'],
    ['PayLater, kartu kredit, KPR', 'PayLater, credit card, mortgage', '後払い・カード・住宅ローン'],
    ['+ Catat Hutang', '+ Add Debt', '+ 借入を追加'],
    ['Bayar Cicilan', 'Pay Installment', '分割払い'],
    ['Bayar dari Dompet', 'Pay from Wallet', '支払い元の財布'],
    ['Hutang & Cicilan', 'Debts & Installments', '借入・分割払い'],
    ['Konfirmasi Bayar', 'Confirm Payment', '支払い確認'],
    ['Nama Hutang / Cicilan', 'Debt / Installment Name', '借入・分割名'],
    ['Pemberi Pinjaman', 'Lender', '貸し手'],
    ['Cicilan / Bulan (Rp)', 'Monthly Installment (Rp)', '月額返済 (Rp)'],
    ['Nominal Pembayaran (Rp)', 'Payment Amount (Rp)', '支払額 (Rp)'],
    ['Sisa Hutang', 'Remaining Debt', '残債'],
    ['Sisa Hutang (Rp)', 'Remaining Debt (Rp)', '残債 (Rp)'],
    ['Sudah Bayar (bln)', 'Paid (months)', '支払済（月数）'],
    ['Tenor (bulan)', 'Term (months)', '期間（ヶ月）'],
    ['Total Aset', 'Total Assets', '総資産'],
    ['Total Hutang (Rp)', 'Total Debt (Rp)', '総負債 (Rp)'],
    ['Ubah', 'Edit', '編集'],
    ['Jenis', 'Type', '種別'],
    ['Catat juga sebagai transaksi pengeluaran', 'Also record as an expense transaction', '支出取引としても記録する'],
    ['Saldo Harian:', 'Daily Balance:', '日別残高:'],
    ['Tagihan & Cicilan:', 'Bills & Installments:', '請求・分割払い:'],
    ['Sisa Bebas:', 'Free Remainder:', '自由残高:'],
    ['Net Worth:', 'Net Worth:', '純資産:'],
    ['Net Worth', 'Net Worth', '純資産'],
    ['/ hari', '/ day', '/ 日'],
    ['Ringkasan terbaru', 'Latest summary', '最新サマリー'],
    ['Belum ada dompet', 'No wallets yet', '財布がありません'],
    ['Tambahkan rekening atau kas tunai pertama', 'Add your first bank account or cash wallet', '最初の口座または現金財布を追加してください'],
    ['Belum ada catatan hutang / cicilan. Tambahkan PayLater, Kartu Kredit, atau KPR agar Net Worth akurat.', 'No debt / installment records yet. Add PayLater, Credit Card, or Mortgage for accurate Net Worth.', '借入・分割の記録がありません。正確な純資産のため後払いやカード、ローンを追加してください。'],
    ['Ganti Tema (Terang / Gelap)', 'Switch Theme (Light / Dark)', 'テーマ切替（ライト / ダーク）'],
    ['PayLater', 'PayLater', '後払い'],
    ['KPR', 'Mortgage', '住宅ローン'],
    ['KPR Rumah / PayLater HP', 'Home Mortgage / Phone PayLater', '住宅ローン / スマホ後払い'],
    ['BCA / SPayLater', 'BCA / SPayLater', 'BCA / SPayLater'],
    ['Aktif', 'Active', '有効'],
    ['Nonaktif', 'Inactive', '無効'],
    ['Belum Aktif', 'Inactive', '未設定'],
    ['Ditolak', 'Denied', '拒否'],
    ['Tersalin!', 'Copied!', 'コピーしました！'],
    ['Gagal Salin', 'Copy Failed', 'コピー失敗'],
    ['Batalkan', 'Cancel', 'キャンセル'],
    ['Batalkan Keluar', 'Cancel Removal', '退出取消'],
    ['Keluarkan', 'Remove', '退出させる'],
    ['Setuju Keluar', 'Approve Removal', '退出を承認'],
    ['Tolak', 'Reject', '却下'],
    ['Stop', 'Stop', '停止'],
    ['Asal', 'Source', '振替元'],
    ['Tujuan', 'Destination', '振替先'],
    ['Asisten Keuangan', 'Financial Assistant', '財務アシスタント'],
    ['Analisa & Saran AI:', 'AI Analysis & Advice:', 'AI分析・アドバイス:'],
    ['Catatan AI', 'AI Note', 'AIメモ'],
    ['Catatan:', 'Notes:', 'メモ:'],
    ['Insight Mingguan Clown', 'Weekly Clown Insight', 'Clown週次インサイト'],
    ['Keuangan Pribadi', 'Personal Finance', '個人家計'],
    ['Kas Bersama', 'Shared Cash', '共有資金'],
    ['Buat Grup Keluarga', 'Create Family Group', 'ファミリーグループ作成'],
    ['Gabung Grup', 'Join Group', 'グループに参加'],
    ['Gabung dengan Kode Undangan', 'Join with Invite Code', '招待コードで参加'],
    ['Nama Grup Keluarga', 'Family Group Name', 'ファミリーグループ名'],
    ['Sinkronisasi Keluarga (Maks 5 User)', 'Family Sync (Max 5 Users)', 'ファミリー同期（最大5名）'],
    ['Buat Tabungan Target Bersama', 'Create Shared Savings Goal', '共同貯蓄目標を作成'],
    ['Gabung Tabungan Bersama (Kode 6 Digit)', 'Join Shared Goal (6-Digit Code)', '共同目標に参加（6桁コード）'],
    ['Beli / Pindah ke Aset', 'Buy / Move to Asset', '資産へ購入・移動'],
    ['+ Pantau', '+ Watch', '+ ウォッチ'],
    ['+ Tambah Aset', '+ Add Asset', '+ 資産を追加'],
    ['+ Tambah Dompet', '+ Add Wallet', '+ 財布を追加'],
    ['-- Bebas / Semua Dompet --', '-- Any / All Wallets --', '-- すべて / 指定なし --'],
    ['-- Pilih / Cari Ticker --', '-- Select / Search Ticker --', '-- ティッカー選択・検索 --'],
    ['Edit Anggaran', 'Edit Budget', '予算を編集'],
    ['Edit Dompet', 'Edit Wallet', '財布を編集'],
    ['Edit Target Tabungan', 'Edit Savings Goal', '貯蓄目標を編集'],
    ['Catat Talangan', 'Add Advance', '立替を記録'],
    ['Simpan Talangan', 'Save Advance', '立替を保存'],
    ['Sudah Diganti', 'Repaid', '返済済'],
    ['Tandai Sudah Diganti', 'Mark as Repaid', '返済済みにする'],
    ['Ikhlaskan', 'Write Off', '免除する'],
    ['Lihat Bukti', 'View Receipt', '証憑を表示'],
    ['Lihat Dokumen', 'View Document', '書類を表示'],
    ['Lihat Dokumen / Foto', 'View Document / Photo', '書類・写真を表示'],
    ['Bukti', 'Receipt', '証憑'],
    ['Bukti tersimpan:', 'Saved proofs:', '保存済証憑:'],
    ['Cek Update', 'Check Update', '更新確認'],
    ['Sinkron Sekarang', 'Sync Now', '今すぐ同期'],
    ['Terhubung ke Cloud Database & Storage.', 'Connected to Cloud Database & Storage.', 'クラウドDB・ストレージ接続済'],
    ['Total Keluar', 'Total Expense', '総支出'],
    ['Total Pemasukan', 'Total Income', '総収入'],
    ['Total Pengeluaran', 'Total Expense', '総支出'],
    ['Total Masuk (6 Bln)', 'Total In (6 Mo)', '総収入（6ヶ月）'],
    ['Total Keluar (6 Bln)', 'Total Out (6 Mo)', '総支出（6ヶ月）'],
    ['Total Keluar Hari Ini', 'Total Spent Today', '本日の支出合計'],
    ['Selisih Bersih', 'Net Difference', '純差額'],
    ['Jumlah Transaksi', 'Transaction Count', '取引件数'],
    ['Rincian Tren Arus Kas (6 Bulan Terakhir)', 'Cashflow Trend (Last 6 Months)', '収支推移（過去6ヶ月）'],
    ['Ringkasan per Kategori', 'Summary by Category', 'カテゴリ別サマリー'],
    ['Diagram Pengeluaran', 'Expense Chart', '支出チャート'],
    ['Diagram Pengeluaran per Kategori', 'Spending by Category Chart', 'カテゴリ別支出チャート'],
    ['Rasio Pengeluaran', 'Expense Ratio', '支出比率'],
    ['Rasio Utang / Cicilan', 'Debt / Installment Ratio', '負債・分割比率'],
    ['Saldo Dompet Aktif', 'Active Wallet Balance', '有効財布残高'],
    ['Total Saldo Dompet', 'Total Wallet Balance', '財布合計残高'],
    ['Total Modal', 'Total Cost', '元本合計'],
    ['Modal', 'Cost', '元本'],
    ['Modal:', 'Cost:', '元本:'],
    ['Modal Tercatat:', 'Recorded Cost:', '記録元本:'],
    ['Nilai', 'Value', '評価額'],
    ['Nilai Pasar', 'Market Value', '時価'],
    ['Nilai Sekarang', 'Current Value', '現在価値'],
    ['Nilai Portofolio Aset', 'Portfolio Asset Value', '資産ポートフォリオ評価額'],
    ['Untung / Rugi', 'Profit / Loss', '損益'],
    ['Update Nilai Sekarang (Rp)', 'Update Current Value (Rp)', '現在価値を更新 (Rp)'],
    ['Total Terkumpul', 'Total Collected', '積立合計'],
    ['Terkumpul', 'Collected', '積立済'],
    ['Terbayar', 'Paid', '支払済'],
    ['Sisa Kebutuhan Target', 'Remaining to Goal', '目標までの残額'],
    ['Transaksi:', 'Transactions:', '取引:'],
    ['Jenis:', 'Type:', '種別:'],
    ['Judul:', 'Title:', 'タイトル:'],
    ['Nama File:', 'File Name:', 'ファイル名:'],
    ['Tanggal Upload:', 'Upload Date:', 'アップロード日:'],
    ['Riwayat:', 'History:', '履歴:'],
    ['Garis', 'Line', '折れ線'],
    ['Lilin', 'Candles', 'ローソク足'],
    ['Sembunyikan Angka', 'Hide Numbers', '金額を隠す'],
    ['Tampilkan Angka', 'Show Numbers', '金額を表示'],
    ['Tampilkan / Sembunyikan Angka', 'Show / Hide Numbers', '金額を表示 / 非表示'],
    ['Lihat Saja', 'Read-Only', '閲覧のみ'],
    ['Tidak ditemukan', 'Not found', '見つかりません'],
    ['Belum ada aset dimiliki.', 'No assets owned yet.', '保有資産がありません。'],
    ['Belum ada catatan talangan atau pengembalian.', 'No advance or repayment records yet.', '立替・返済記録がありません。'],
    ['Belum ada data master.', 'No master data yet.', 'マスターデータがありません。'],
    ['Belum ada dompet bersama. Klik + Dompet.', 'No shared wallets yet. Tap + Wallet.', '共有財布がありません。「+ 財布」をタップ。'],
    ['Belum ada pengeluaran pada bulan ini.', 'No expenses recorded this month.', '今月の支出はありません。'],
    ['Belum ada pengeluaran tercatat hari ini.', 'No expenses recorded today.', '本日の支出はありません。'],
    ['Belum ada tagihan rutin keluarga (Listrik, Air, WiFi). Klik + Tagihan.', 'No recurring family bills yet (Power, Water, WiFi). Tap + Bill.', '家族の定期請求がありません。「+ 請求」をタップ。'],
    ['Belum ada transaksi keluarga.', 'No family transactions yet.', '家族の取引がありません。'],
    ['Belum ada transaksi pada periode ini.', 'No transactions in this period.', 'この期間の取引はありません。'],
    ['Klik tombol di bawah untuk membuka dokumen.', 'Tap the button below to open the document.', '下のボタンから書類を開けます。'],
    ['Klik tombol di bawah untuk membuka file di Cloud Storage.', 'Tap the button below to open the file in Cloud Storage.', '下のボタンからクラウドのファイルを開けます。'],
    ['Membuka kamera...', 'Opening camera...', 'カメラを起動中...'],
    ['Memuat pratinjau...', 'Loading preview...', 'プレビューを読み込み中...'],
    ['Memuat riwayat percakapan...', 'Loading chat history...', '会話履歴を読み込み中...'],
    ['Mencari dokumen...', 'Searching documents...', '書類を検索中...'],
    ['Mengupload Kwitansi...', 'Uploading Receipt...', '領収書をアップロード中...'],
    ['Menyelesaikan pembaruan...', 'Finishing update...', '更新を完了中...'],
    ['Memeriksa pembaruan sistem...', 'Checking for system updates...', '更新を確認中...'],
    ['Memasang fitur & pembaruan aplikasi...', 'Installing app features & updates...', '機能と更新をインストール中...'],
    ['Sedang mendownload', 'Downloading', 'ダウンロード中'],
    ['Sedang proses instalasi', 'Installing', 'インストール中'],
    ['Siap...', 'Ready...', '準備完了...'],
    ['Mohon tunggu sebentar...', 'Please wait a moment...', 'しばらくお待ちください...'],
    ['Tidak dapat memeriksa pembaruan saat ini.', 'Unable to check for updates right now.', '現在、更新を確認できません。'],
    ['Pembaruan sistem dan perbaikan stabilitas tersedia.', 'System updates and stability improvements are available.', 'システム更新と安定性改善があります。'],
    ['Perbaikan dan peningkatan performa aplikasi.', 'Bug fixes and app performance improvements.', '不具合修正とパフォーマンス改善。'],
    ['Izin kamera ditolak / tidak tersedia. Gunakan Galeri.', 'Camera permission denied / unavailable. Use Gallery.', 'カメラが許可されていません。写真ライブラリを使用してください。'],
    ['Kamera dinonaktifkan di Pengaturan. Gunakan Galeri atau aktifkan kembali.', 'Camera disabled in Settings. Use Gallery or re-enable it.', '設定でカメラが無効です。写真ライブラリを使用してください。'],
    ['Kamera tidak didukung di browser ini. Gunakan tombol Galeri.', 'Camera not supported in this browser. Use Gallery.', 'このブラウザはカメラ非対応です。写真ライブラリを使用してください。'],
    ['Browser/perangkat ini tidak mendukung biometrik WebAuthn', 'This browser/device does not support WebAuthn biometrics', 'この端末はWebAuthn生体認証に非対応です'],
    ['Chat Support Admin membutuhkan koneksi internet & akun login.', 'Admin Support Chat requires internet connection & signed-in account.', 'サポートチャットはネット接続とログインが必要です。'],
    ['Mode Offline aktif:', 'Offline Mode active:', 'オフラインモード有効:'],
    ['Mode Demo Lokal aktif (data di browser). Isi URL Server untuk sinkronisasi online.', 'Local Demo Mode active (browser storage). Set Server URL for online sync.', 'ローカルデモモード（ブラウザ保存）。オンライン同期にはサーバーURLが必要です。'],
    ['Masa Aktif Berakhir (Minggu 1 — Read-Only)', 'Plan Expired (Week 1 — Read-Only)', '有効期限切れ（第1週・閲覧のみ）'],
    ['Akun Dibekukan (Minggu ke-2)', 'Account Frozen (Week 2)', 'アカウント凍結（第2週）'],
    ['Minggu 1 (Mode Lihat Saja):', 'Week 1 (Read-Only):', '第1週（閲覧のみ）:'],
    ['Minggu ke-1:', 'Week 1:', '第1週:'],
    ['Minggu ke-2:', 'Week 2:', '第2週:'],
    ['Minggu ke-3:', 'Week 3:', '第3週:'],
    ['Ketentuan Setelah Masa Aktif Habis:', 'Policy After Plan Expiration:', '期限切れ後の扱い:'],
    ['Klik untuk rincian pemasukan', 'Click for income details', '収入の詳細を表示'],
    ['Klik untuk rincian pengeluaran', 'Click for expense details', '支出の詳細を表示'],
    ['Klik untuk rincian pengeluaran per kategori', 'Click for category spending details', 'カテゴリ別支出の詳細を表示'],
    ['Dikirim dari E-Management Money.', 'Sent from E-Management Money.', 'E-Management Money から送信'],
    ['(Menunggu konfirmasi)', '(Awaiting confirmation)', '（確認待ち）'],
    ['(Pembuat)', '(Creator)', '（作成者）'],
    ['Masuk...', 'Signing in...', 'ログイン中...'],
    ['Menyimpan...', 'Saving...', '保存中...'],
    ['Menghapus...', 'Deleting...', '削除中...'],
    ['Mengunggah...', 'Uploading...', 'アップロード中...'],
    ['Sangat Baik', 'Very Good', '非常に良好'],
    ['Baik', 'Good', '良好'],
    ['Normal', 'Normal', '普通'],
    ['Jelek', 'Poor', '不調'],
    ['Sangat Jelek', 'Very Poor', '非常に不調'],
    ['Analisa & Saran Aset AI', 'AI Asset Analysis & Advice', 'AI資産分析・アドバイス'],
    ['Langkah Selanjutnya', 'Next Steps', '次の一手'],
    ['Analisa Ulang', 'Re-analyze', '再分析'],
    ['Menganalisa portofolio & pasar...', 'Analyzing portfolio & market...', 'ポートフォリオと市場を分析中...'],
    ['Belum ada aset untuk dianalisa.', 'No assets to analyze yet.', '分析できる資産がありません。'],
    ['Tambahkan aset pertama agar AI dapat menganalisa kondisi portofolio & pasar Anda.', 'Add your first asset so AI can analyze your portfolio & market conditions.', '最初の資産を追加すると、AIがポートフォリオと市場を分析します。'],
    ['Kantong', 'Pockets', 'ポケット'],
    ['Buat Kantong', 'Create Pocket', 'ポケット作成'],
    ['+ Buat Kantong', '+ Create Pocket', '+ ポケット作成'],
    ['Edit Kantong', 'Edit Pocket', 'ポケット編集'],
    ['Hapus Kantong?', 'Delete Pocket?', 'ポケットを削除しますか？'],
    ['Kantong dihapus.', 'Pocket deleted.', 'ポケットを削除しました。'],
    ['Simpan Kantong', 'Save Pocket', 'ポケット保存'],
    ['Nama Kantong', 'Pocket Name', 'ポケット名'],
    ['Jenis Kantong', 'Pocket Type', 'ポケット種別'],
    ['Terkunci', 'Locked', 'ロック'],
    ['Isi', 'Top Up', '入金'],
    ['Isi Kantong', 'Top Up Pocket', 'ポケットへ入金'],
    ['Pakai / Bayar', 'Use / Pay', '使用・支払'],
    ['Bayar Tagihan', 'Pay Bill', '請求を支払う'],
    ['Kembalikan ke Saldo', 'Return to Balance', '自由残高へ戻す'],
    ['Total Dana di Kantong', 'Total in Pockets', 'ポケット合計'],
    ['Saldo Bebas', 'Free Balance', '自由残高'],
    ['Saldo Bebas:', 'Free Balance:', '自由残高:'],
    ['Dana Kantong:', 'Pockets Fund:', 'ポケット資金:'],
    ['Terpisah di Kantong:', 'Set aside in Pockets:', 'ポケット保管中:'],
    ['Saldo Awal Siklus:', 'Cycle Start Balance:', '周期開始残高:'],
    ['Atur Saldo Siklus', 'Adjust Cycle Balance', '周期残高を調整'],
    ['Saldo awal siklus diperbarui.', 'Cycle start balance updated.', '周期開始残高を更新しました。'],
    ['Dana dipisahkan ke Kantong.', 'Funds moved to Pocket.', 'ポケットに資金を分けました。'],
    ['Pembayaran dari Kantong tercatat.', 'Pocket payment recorded.', 'ポケットからの支払いを記録しました。'],
    ['Dana dikembalikan ke Saldo Bebas.', 'Funds returned to Free Balance.', '自由残高に戻しました。'],
    ['Gagal menyimpan kantong.', 'Failed to save pocket.', 'ポケットの保存に失敗しました。'],
    ['Aman', 'Safe', '安全'],
    ['Mepet', 'Tight', '注意'],
    ['Boros', 'Over Budget', '使いすぎ'],
    ['Peringatan Boros!', 'Over-Budget Warning!', '使いすぎ警告！'],
    ['Pengeluaran Hari Ini Mepet!', 'Daily Budget Almost Reached!', '本日の予算上限間近！'],
    ['Saldo di dalam kantong ini akan kembali menjadi Saldo Bebas.', 'Balance in this pocket will return to your Free Balance.', 'このポケットの残高は自由残高に戻ります。'],
    ['Belum ada kantong. Buat kantong untuk memisahkan uang kost, listrik, air, tabungan, atau dana hari tua dari Saldo Bebas.', 'No pockets yet. Create a pocket to separate rent, utilities, savings, or retirement funds from your Free Balance.', 'ポケットがありません。家賃・光熱費・貯蓄・老後資金を自由残高と分けて管理しましょう。'],
    ['Dompet Pembayar', 'Payment Wallet', '支払元の財布'],
    ['Keterangan Transaksi', 'Transaction Description', '取引内容'],
    ['Saldo Saat Ini (Rp)', 'Current Balance (Rp)', '現在残高 (Rp)'],
    ['Target (Opsional)', 'Target (Optional)', '目標額（任意）'],
    ['Tgl Jatuh Tempo (1-31, Opsional)', 'Due Day (1-31, Optional)', '支払日（1〜31・任意）'],
  ];

  const EXACT = { en: Object.create(null), ja: Object.create(null) };
  const EXACT_LOWER = { en: Object.create(null), ja: Object.create(null) };
  for (let i = 0; i < ENTRIES.length; i++) {
    const [idText, enText, jaText] = ENTRIES[i];
    EXACT.en[idText] = enText;
    EXACT.ja[idText] = jaText;
    EXACT_LOWER.en[idText.toLowerCase()] = enText;
    EXACT_LOWER.ja[idText.toLowerCase()] = jaText;
  }

  const PATTERNS = [
    { re: /^(\d+)\s+Dompet Aktif$/i, en: (_, n) => `${n} Active Wallet${Number(n) === 1 ? '' : 's'}`, ja: (_, n) => `${n}個の有効な財布` },
    { re: /^Hemat\s+(\d+%)$/i, en: (_, p) => `Saved ${p}`, ja: (_, p) => `貯蓄 ${p}` },
    { re: /^(\d+)\s+transaksi$/i, en: (_, n) => `${n} transaction${Number(n) === 1 ? '' : 's'}`, ja: (_, n) => `${n}件の取引` },
    { re: /^(\d+)\s+pengeluaran$/i, en: (_, n) => `${n} expense${Number(n) === 1 ? '' : 's'}`, ja: (_, n) => `${n}件の支出` },
    { re: /^(\d+)\s+aset dimiliki$/i, en: (_, n) => `${n} asset${Number(n) === 1 ? '' : 's'} owned`, ja: (_, n) => `保有資産 ${n}件` },
    { re: /^(\d+)\s+bukti tersimpan$/i, en: (_, n) => `${n} receipt${Number(n) === 1 ? '' : 's'} saved`, ja: (_, n) => `領収書 ${n}件保存済` },
    { re: /^(\d+)\s+dompet terdaftar$/i, en: (_, n) => `${n} wallet${Number(n) === 1 ? '' : 's'} registered`, ja: (_, n) => `登録財布 ${n}件` },
    { re: /^(\d+)\s+terpakai$/i, en: (_, n) => `${n} used`, ja: (_, n) => `${n}件使用済` },
    { re: /^(\d+)\s+total terdaftar$/i, en: (_, n) => `${n} total registered`, ja: (_, n) => `合計 ${n}件登録` },
    { re: /^(\d+)\s*\/\s*10 teman$/i, en: (_, n) => `${n} / 10 friends`, ja: (_, n) => `${n} / 10人` },
    { re: /^(\d+)\s+teman menunggu pembelian paket$/i, en: (_, n) => `${n} friend${Number(n) === 1 ? '' : 's'} pending plan purchase`, ja: (_, n) => `プラン購入待ち ${n}人` },
    { re: /^Sisa\s+(\d+)\s+hari$/i, en: (_, n) => `${n} day${Number(n) === 1 ? '' : 's'} left`, ja: (_, n) => `残り${n}日` },
    { re: /^Menuju tgl\s+(\d+)$/i, en: (_, d) => `Until day ${d}`, ja: (_, d) => `${d}日まで` },
    { re: /^Maksimal\s+(\d+)\s+Dompet\s*\/\s*Rekening$/i, en: (_, n) => `Up to ${n} Wallets / Accounts`, ja: (_, n) => `最大${n}個の財布 / 口座` },
    { re: /^Maks\.\s*(\d+)\s+Dompet$/i, en: (_, n) => `Max ${n} Wallets`, ja: (_, n) => `最大${n}財布` },
    { re: /^Tanggal Awal Bulan:\s*(\d+)$/i, en: (_, d) => `Month Start Day: ${d}`, ja: (_, d) => `月次開始日: ${d}` },
    { re: /^Tanggal\s+(\d+)$/i, en: (_, d) => `Day ${d}`, ja: (_, d) => `${d}日` },
    { re: /^Diskon\s+(\d+%)$/i, en: (_, p) => `${p} Discount`, ja: (_, p) => `${p}割引` },
    { re: /^Estimasi Modal:\s*(.+)$/i, en: (_, v) => `Estimated Cost: ${v}`, ja: (_, v) => `推定元本: ${v}` },
    { re: /^(\d+)\s+belum dibaca$/i, en: (_, n) => `${n} unread`, ja: (_, n) => `未読 ${n}件` },
    { re: /^Masuk:\s*(.+)$/i, en: (_, v) => `In: ${v}`, ja: (_, v) => `入金: ${v}` },
    { re: /^Keluar:\s*(.+)$/i, en: (_, v) => `Out: ${v}`, ja: (_, v) => `出金: ${v}` },
    { re: /^Sisa\s+(.+)$/i, en: (_, v) => `Remaining ${v}`, ja: (_, v) => `残り ${v}` },
    { re: /^(.+)\s+kini\s+Lunas$/i, en: (_, t) => `${t} is now Paid`, ja: (_, t) => `${t} が支払済になりました` },
    { re: /^Rincian Pemasukan\s*\((.+)\)$/i, en: (_, m) => `Income Details (${m})`, ja: (_, m) => `収入詳細 (${m})` },
    { re: /^Rincian Pengeluaran per Kategori\s*\((.+)\)$/i, en: (_, m) => `Spending by Category (${m})`, ja: (_, m) => `カテゴリ別支出詳細 (${m})` },
    { re: /^Rincian Pengeluaran\s*\((.+)\)$/i, en: (_, m) => `Expense Details (${m})`, ja: (_, m) => `支出詳細 (${m})` },
    { re: /^Pengeluaran Hari Ini\s*\((\d+)\)$/i, en: (_, n) => `Today's Expenses (${n})`, ja: (_, n) => `本日の支出 (${n})` },
  ];

  function translateAtom(trimmed, lang) {
    const dict = EXACT[lang];
    const lowerDict = EXACT_LOWER[lang];
    if (Object.prototype.hasOwnProperty.call(dict, trimmed)) {
      return dict[trimmed];
    }
    const lower = trimmed.toLowerCase();
    if (Object.prototype.hasOwnProperty.call(lowerDict, lower)) {
      const hit = lowerDict[lower];
      if (lang === 'en' && trimmed === trimmed.toUpperCase() && /[A-Z]/.test(trimmed)) {
        return hit.toUpperCase();
      }
      return hit;
    }
    for (let i = 0; i < PATTERNS.length; i++) {
      const p = PATTERNS[i];
      if (p.re.test(trimmed)) {
        return trimmed.replace(p.re, p[lang]);
      }
    }
    return trimmed;
  }

  function translateString(raw, lang) {
    if (!raw || lang === 'id') return raw;
    if (!EXACT[lang]) return raw;
    const trimmed = raw.trim();
    if (!trimmed) return raw;
    const lead = raw.slice(0, raw.indexOf(trimmed));
    const trail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
    const direct = translateAtom(trimmed, lang);
    if (direct !== trimmed) return lead + direct + trail;
    // Compound strings joined by " • " (e.g. "GOPAY • Tagihan & Utilitas", "3 transaksi • Masuk: Rp 10.000 • Keluar: Rp 5.000")
    if (trimmed.includes(' • ')) {
      const parts = trimmed.split(' • ');
      let changed = false;
      const mapped = parts.map((part) => {
        const tPart = translateAtom(part.trim(), lang);
        if (tPart !== part.trim()) changed = true;
        return tPart;
      });
      if (changed) return lead + mapped.join(' • ') + trail;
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
    // Let i18n.js own [data-i18n] nodes directly to prevent stale revert races
    if (el.hasAttribute('data-i18n')) return true;
    if (el.classList && (el.classList.contains('mono') || el.classList.contains('v6-mask-target'))) {
      const txt = (el.textContent || '').trim();
      if (/^[+-]?Rp\s|^[\d.,\s%xRp+-]+$/.test(txt)) return true;
    }
    return false;
  }

  let isApplying = false;
  let observerTimer = null;
  let activeObserver = null;

  function pauseObserver() {
    if (!activeObserver) return;
    try {
      activeObserver.takeRecords();
      activeObserver.disconnect();
    } catch {}
  }

  function resumeObserver() {
    if (!activeObserver || !document.body || resolveLang() === 'id') return;
    try {
      activeObserver.observe(document.body, {
        childList: true,
        subtree: true,
      });
    } catch {}
  }

  function applyFullI18n(rootEl) {
    if (isApplying) return;
    isApplying = true;
    pauseObserver();
    try {
      const lang = resolveLang();
      const root = rootEl || document.body;
      if (!root) return;

      document.documentElement.lang = lang;

      const attrNodes = root.querySelectorAll ? root.querySelectorAll('[placeholder], [title], [aria-label]') : [];
      for (let i = 0; i < attrNodes.length; i++) {
        const el = attrNodes[i];
        ['placeholder', 'title', 'aria-label'].forEach((attr) => {
          if (!el.hasAttribute(attr)) return;
          if ((attr === 'placeholder' && el.hasAttribute('data-i18n-placeholder'))
            || (attr === 'title' && el.hasAttribute('data-i18n-title'))
            || (attr === 'aria-label' && el.hasAttribute('data-i18n-aria'))) {
            return;
          }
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

      const changedSelects = new Set();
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
        let nextText = lang === 'id' ? origText : translateString(origText, lang);
        if (lang !== 'id') {
          const expectedPrev = translateString(origText, lang);
          if (curText !== origText && curText !== expectedPrev && !/[ぁ-んァ-ン一-龯]/.test(curText)) {
            const candidateTranslated = translateString(curText, lang);
            if (candidateTranslated !== curText) {
              textOrigMap.set(node, curText);
              nextText = candidateTranslated;
            }
          }
        }
        if (curText !== nextText) {
          node.nodeValue = nextText;
          const parent = node.parentElement;
          if (parent && parent.tagName === 'OPTION' && parent.parentElement && parent.parentElement.tagName === 'SELECT') {
            changedSelects.add(parent.parentElement);
          }
        }
      }

      // Only refresh custom searchable selects whose <option> text actually changed
      if (changedSelects.size > 0 && typeof window.syncSearchSelect === 'function') {
        changedSelects.forEach((sel) => {
          if (sel && sel.dataset && sel.dataset.ssInit === '1') {
            window.syncSearchSelect(sel);
          }
        });
      }
    } finally {
      isApplying = false;
      if (resolveLang() === 'id') {
        pauseObserver();
      } else {
        resumeObserver();
      }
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
    if (!activeObserver) {
      activeObserver = new MutationObserver(() => {
        if (isApplying || resolveLang() === 'id') return;
        clearTimeout(observerTimer);
        observerTimer = setTimeout(() => {
          applyFullI18n(document.body);
        }, 150);
      });
    }
    if (resolveLang() !== 'id') {
      resumeObserver();
    } else {
      pauseObserver();
    }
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
