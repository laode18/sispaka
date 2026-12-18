-- phpMyAdmin SQL Dump
-- version 5.2.3
-- https://www.phpmyadmin.net/
--
-- Host: localhost:3306
-- Generation Time: Dec 18, 2026 at 06:04 PM
-- Server version: 8.0.30
-- PHP Version: 8.1.10

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `sispaka_liangkobori`
--

-- --------------------------------------------------------

--
-- Table structure for table `ai_recommendations`
--

CREATE TABLE `ai_recommendations` (
  `id` int NOT NULL,
  `recommendation_text` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `target_condition` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Misal: "Kepadatan Tinggi di Gua A"',
  `action_type` enum('reroute','limit_access','promote_alternative') COLLATE utf8mb4_unicode_ci DEFAULT 'reroute',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `ai_recommendations`
--

INSERT INTO `ai_recommendations` (`id`, `recommendation_text`, `target_condition`, `action_type`, `is_active`, `created_at`) VALUES
(1, 'Sistem merekomendasikan kunjungan ke Gua Metanduno karena Gua Liangkobori Utama sedang mengalami kepadatan tinggi.', 'Kepadatan Tinggi di Gua Liangkobori', 'reroute', 1, '2026-11-16 13:42:46');

-- --------------------------------------------------------

--
-- Table structure for table `contact_messages`
--

CREATE TABLE `contact_messages` (
  `id` int NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(150) COLLATE utf8mb4_unicode_ci NOT NULL,
  `phone` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `subject` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `category` enum('general','visit_info','suggestion','complaint','other') COLLATE utf8mb4_unicode_ci DEFAULT 'general',
  `message` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `status` enum('unread','read','replied') COLLATE utf8mb4_unicode_ci DEFAULT 'unread',
  `reply_content` text COLLATE utf8mb4_unicode_ci,
  `replied_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `contact_messages`
--

INSERT INTO `contact_messages` (`id`, `name`, `email`, `phone`, `subject`, `category`, `message`, `status`, `reply_content`, `replied_at`, `created_at`, `updated_at`) VALUES
(1, 'Budi Santoso', 'budi@example.com', '', 'Pertanyaan jam buka', 'visit_info', 'Apakah kawasan buka hari libur nasional?', 'read', NULL, NULL, '2026-11-16 16:56:12', '2026-11-28 17:20:58'),
(2, 'Budi Santoso', 'budi@example.com', '', 'Pertanyaan jam buka2', 'general', 'Hei you', 'replied', 'testing aja', '2026-11-16 11:22:10', '2026-11-16 18:01:48', '2026-11-16 18:22:09'),
(3, 'Nei', 'neishaode@gmail.com', '081122334455', 'Pertanyaan jam buka', 'general', 'Kapan ya bukanya?', 'replied', 'Hallo', '2026-11-16 11:29:37', '2026-11-16 18:23:48', '2026-11-16 18:29:41'),
(4, 'John Doe', 'zlucifesr01@gmail.com', '', 'Test saja', 'visit_info', 'Test test test', 'unread', NULL, NULL, '2026-11-28 17:24:21', NULL),
(5, 'Neisha', 'zlucifesr01@gmail.com', '08623273899', 'Test 2', 'general', 'Hallo, World?', 'read', NULL, NULL, '2026-11-28 17:27:08', '2026-11-28 20:04:32');

-- --------------------------------------------------------

--
-- Table structure for table `destinations`
--

CREATE TABLE `destinations` (
  `id` int NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci,
  `history_info` text COLLATE utf8mb4_unicode_ci,
  `latitude` decimal(10,8) DEFAULT NULL,
  `longitude` decimal(11,8) DEFAULT NULL,
  `facilities` text COLLATE utf8mb4_unicode_ci,
  `estimated_duration` int DEFAULT NULL COMMENT 'Dalam menit',
  `status` enum('active','maintenance','closed') COLLATE utf8mb4_unicode_ci DEFAULT 'active',
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `destinations`
--

INSERT INTO `destinations` (`id`, `name`, `description`, `history_info`, `latitude`, `longitude`, `facilities`, `estimated_duration`, `status`, `image_url`, `created_at`) VALUES
(1, 'Gua Liangkobori Utama', 'Gua utama dengan lukisan cadas prasejarah.', 'Berusia ribuan tahun, menjadi ikon cagar budaya.', -4.76120000, 122.45670000, 'Jalur setapak, Penerangan', 45, 'active', '/uploads/destinations/19740882c97048eeb3b197ce78767c3d.jpg', '2026-11-16 13:42:46'),
(2, 'Gua Metanduno', 'Gua dengan formasi stalaktit dan stalagmit unik.', 'Memiliki nilai arkeologis dan geologis tinggi.', -4.76230000, 122.45780000, 'Pagar pengaman, Tanda peringatan', 30, 'active', '/uploads/destinations/fa9ed285dce847e2bc3e59e29829b697.jpg', '2026-11-16 13:42:46'),
(3, 'Gua Kaghati', 'Gua dengan panorama alam memukau.', 'Sering digunakan untuk penelitian geologi.', -4.76340000, 122.45890000, 'Area istirahat', 40, 'active', '/uploads/destinations/d5e40133654e49a5b1b8fc37c6c33031.jpg', '2026-11-16 13:42:46');

-- --------------------------------------------------------

--
-- Table structure for table `destination_galleries`
--

CREATE TABLE `destination_galleries` (
  `id` int NOT NULL,
  `destination_id` int NOT NULL,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `caption` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `is_featured` tinyint(1) DEFAULT '0'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `destination_predictions`
--

CREATE TABLE `destination_predictions` (
  `id` int NOT NULL,
  `destination_id` int NOT NULL,
  `prediction_date` date NOT NULL,
  `predicted_visitors` int DEFAULT NULL,
  `crowd_level` enum('low','medium','high','very_high') COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `confidence_score` decimal(5,2) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `destination_qr_codes`
--

CREATE TABLE `destination_qr_codes` (
  `id` int NOT NULL,
  `destination_id` int DEFAULT NULL,
  `qr_code_string` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `location_type` enum('entrance','inside','exit') COLLATE utf8mb4_unicode_ci DEFAULT 'inside',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `qr_image_path` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `destination_qr_codes`
--

INSERT INTO `destination_qr_codes` (`id`, `destination_id`, `qr_code_string`, `location_type`, `is_active`, `created_at`, `qr_image_path`) VALUES
(1, NULL, 'ENTRANCE-MAIN-GATE-001', 'entrance', 1, '2026-11-16 13:42:46', NULL),
(2, 1, 'DEST-LK001-INSIDE', 'inside', 1, '2026-11-16 13:42:46', NULL),
(3, 2, 'DEST-MET002-INSIDE', 'inside', 1, '2026-11-16 13:42:46', NULL),
(5, NULL, 'ENTRANCE-MAIN', 'entrance', 1, '2026-11-17 05:47:05', '/uploads/qrcodes/ENTRANCE-MAIN.png');

-- --------------------------------------------------------

--
-- Table structure for table `download_logs`
--

CREATE TABLE `download_logs` (
  `id` int NOT NULL,
  `report_type` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `report_name` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `format` enum('CSV','Excel','PDF') COLLATE utf8mb4_unicode_ci NOT NULL,
  `file_size` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `downloaded_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `user_id` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `download_logs`
--

INSERT INTO `download_logs` (`id`, `report_type`, `report_name`, `format`, `file_size`, `downloaded_at`, `user_id`) VALUES
(1, 'visits', 'Laporan Kunjungan_November 2024', 'CSV', '245 KB', '2024-11-18 03:30:00', NULL),
(2, 'destinations', 'Laporan Destinasi_Q4 2024', 'Excel', '128 KB', '2024-11-17 07:20:00', NULL),
(3, 'analytics', 'Laporan Analisis_Mingguan', 'PDF', '1.2 MB', '2024-11-16 02:15:00', NULL),
(4, 'destinations', 'Laporan Destinasi_2026-11-18', 'Excel', 'N/A', '2026-11-18 17:40:23', 1),
(5, 'visits', 'Laporan_visits_2026-11-28', 'Excel', 'N/A', '2026-11-28 18:47:47', 1),
(6, 'visits', 'Laporan_visits_2026-11-28', 'PDF', 'N/A', '2026-11-28 18:49:52', 1),
(7, 'visits', 'Laporan_visits_2026-11-28', 'Excel', 'N/A', '2026-11-28 18:58:28', 1),
(8, 'visits', 'Laporan_Kunjungan_2026-11-28', 'PDF', '262.4 KB', '2026-11-28 19:10:41', 1),
(9, 'visits', 'Laporan_Kunjungan_2026-11-28', 'Excel', '13.4 KB', '2026-11-28 19:11:43', 1),
(10, 'visits', 'Laporan_Kunjungan_2026-11-28', 'CSV', '7.7 KB', '2026-11-28 19:12:07', 1);

-- --------------------------------------------------------

--
-- Table structure for table `facilities`
--

CREATE TABLE `facilities` (
  `id` int NOT NULL,
  `name` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `type` enum('toilet','parking','health','food','prayer','other') COLLATE utf8mb4_unicode_ci NOT NULL,
  `location_description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `latitude` decimal(10,8) NOT NULL,
  `longitude` decimal(11,8) NOT NULL,
  `status` enum('active','maintenance','closed') COLLATE utf8mb4_unicode_ci DEFAULT 'active',
  `condition_notes` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `facilities`
--

INSERT INTO `facilities` (`id`, `name`, `type`, `location_description`, `latitude`, `longitude`, `status`, `condition_notes`, `created_at`) VALUES
(1, 'Toilet Utama', 'toilet', 'Dekat Pintu Masuk', -4.76076900, 122.45627400, 'active', NULL, '2026-11-18 14:30:39'),
(2, 'Area Parkir', 'parking', 'Zona A Depan', -4.76080000, 122.45630000, 'active', NULL, '2026-11-18 14:30:39'),
(3, 'Pos P3K', 'health', 'Posko Utama', -4.76150000, 122.45700000, 'active', NULL, '2026-11-18 14:30:39'),
(4, 'Warung Bu Ira', 'food', 'Jalur Liangkobori', -4.76180000, 122.45750000, 'active', NULL, '2026-11-18 14:30:39');

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `id` int NOT NULL,
  `user_id` int NOT NULL,
  `token` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------

--
-- Table structure for table `site_contents`
--

CREATE TABLE `site_contents` (
  `id` int NOT NULL,
  `section` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  `content` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `site_contents`
--

INSERT INTO `site_contents` (`id`, `section`, `title`, `content`, `updated_at`) VALUES
(1, 'about', 'Profil & Sejarah Kawasan', 'Gua Liangkobori merupakan situs cagar budaya nasional yang menyimpan jejak peradaban prasejarah ribuan tahun lalu. Kami berkomitmen untuk melestarikan nilai arkeologis dan ekologis kawasan ini.', '2026-11-18 16:07:13'),
(2, 'rules', 'Aturan Kunjungan', '1. Dilarang merusak formasi batuan atau lukisan cadas.\n2. Wajib didampingi oleh pemandu wisata resmi.\n3. Dilarang membuang sampah sembarangan di dalam kawasan.\n4. Dilarang menggunakan flash saat memotret.', '2026-11-18 16:07:13'),
(3, 'contact', 'Informasi Kontak', 'Kantor Pengelola: +62 812-3456-7890\nEmail: info@liangkoboris.go.id\nAlamat: Jl. Liangkobori, Sulawesi Tenggara', '2026-11-18 16:13:10');

-- --------------------------------------------------------

--
-- Table structure for table `site_guidelines`
--

CREATE TABLE `site_guidelines` (
  `id` int NOT NULL,
  `destination_id` int DEFAULT NULL,
  `guideline_type` enum('achievement','rule') COLLATE utf8mb4_unicode_ci NOT NULL,
  `title` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `description` text COLLATE utf8mb4_unicode_ci NOT NULL,
  `image_url` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `source_link` varchar(500) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `icon` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Award',
  `order_index` int DEFAULT '0',
  `is_active` tinyint(1) DEFAULT '1',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `site_guidelines`
--

INSERT INTO `site_guidelines` (`id`, `destination_id`, `guideline_type`, `title`, `description`, `image_url`, `source_link`, `icon`, `order_index`, `is_active`, `created_at`) VALUES
(1, NULL, 'achievement', 'Rekor MURI Lukisan Cadas', 'Gua Liangkobori memiliki koleksi lukisan cadas prasejarah tertua dan terlengkap di Indonesia yang telah diakui oleh MURI pada tahun 2015.', '/uploads/guidelines/bc9615b3358a4aea8fc7088e6eb6ef50.jpg', 'https://muri.org/rekor/lukisan-cadas-tertua-indonesia', 'Award', 1, 1, '2026-12-13 10:49:57'),
(2, NULL, 'achievement', 'Guinness World Records Nominee', 'Kawasan Liangkobori masuk dalam nominasi Guinness World Records sebagai situs prasejarah dengan kerapatan artefak tertinggi per meter persegi.', '/uploads/guidelines/a4c4366136eb47c7ad1698f34dd0abe4.jpg', 'https://www.guinnessworldrecords.com/world-records/liangkobori', 'Globe', 2, 1, '2026-12-13 10:49:57'),
(3, NULL, 'achievement', 'Warisan Budaya ASEAN', 'Diakui sebagai Warisan Budaya ASEAN pada tahun 2022 atas upaya pelestarian luar biasa dan nilai arkeologis yang universal.', '/uploads/guidelines/bb97c9fb966a41d0849f777291f7e18b.jpg', 'https://aseanculture.org/heritage/liangkobori', 'Award', 3, 1, '2026-12-13 10:49:57'),
(4, NULL, 'rule', 'Dilarang Menyentuh Lukisan Cadas', 'Demi kelestarian warisan budaya, pengunjung dilarang keras menyentuh, menggores, atau merusak lukisan cadas di dalam gua. Minyak dari kulit tangan dapat merusak pigmen purba.', NULL, NULL, 'AlertTriangle', 1, 1, '2026-12-18 01:08:01'),
(5, NULL, 'rule', 'Dilarang Menggunakan Flash Kamera', 'Penggunaan lampu flash kamera atau sumber cahaya buatan yang kuat dilarang karena dapat memicu pertumbuhan mikroorganisme dan merusak lukisan purba.', NULL, NULL, 'AlertTriangle', 2, 1, '2026-12-18 01:08:01'),
(6, NULL, 'rule', 'Wajib Dipandu Pemandu Lokal', 'Untuk keamanan, edukasi, dan pelestarian, setiap pengunjung wajib didampingi oleh pemandu wisata lokal bersertifikat selama berada di dalam kawasan gua.', NULL, NULL, 'Shield', 3, 1, '2026-12-18 01:08:01'),
(7, NULL, 'rule', 'Jaga Kebersihan Kawasan', 'Dilarang membuang sampah sembarangan, membawa makanan/minuman ke dalam area gua, dan membuat kegaduhan yang dapat mengganggu ekosistem kelelawar.', NULL, NULL, 'CheckCircle', 4, 1, '2026-12-18 01:08:01');

-- --------------------------------------------------------

--
-- Table structure for table `system_settings`
--

CREATE TABLE `system_settings` (
  `id` int NOT NULL,
  `category` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `setting_key` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `setting_value` text COLLATE utf8mb4_unicode_ci,
  `description` varchar(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `updated_by` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `system_settings`
--

INSERT INTO `system_settings` (`id`, `category`, `setting_key`, `setting_value`, `description`, `updated_at`, `updated_by`) VALUES
(1, 'system', 'app_name', 'SISPATA', 'Nama singkat aplikasi', '2026-11-18 17:56:39', 1),
(2, 'system', 'app_full_name', 'Sistem Pendukung Keputusan Pariwisata Berkelanjutan', 'Nama lengkap aplikasi', '2026-11-18 17:56:39', 1),
(3, 'system', 'organization', 'Kawasan Cagar Budaya Nasional Gua Liangkobori', 'Nama organisasi pengelola', '2026-11-18 17:56:39', 1),
(4, 'system', 'email_from', 'noreply@liangkobori.go.id', 'Email pengirim notifikasi', '2026-11-18 17:56:39', 1),
(5, 'system', 'timezone', 'Asia/Jayapura', 'Zona waktu aplikasi', '2026-11-18 18:12:51', 1),
(6, 'system', 'language', 'id', 'Bahasa aplikasi (id/en)', '2026-11-18 17:56:39', 1),
(7, 'system', 'maintenance_mode', 'false', 'Mode maintenance (true/false)', '2026-11-18 17:56:39', 1),
(8, 'ai', 'model_type', 'Random Forest Regressor', 'Tipe model ML yang digunakan', '2026-11-18 17:53:30', 1),
(9, 'ai', 'model_version', 'v2.6', 'Versi model saat ini', '2026-12-06 06:09:39', 1),
(10, 'ai', 'accuracy_threshold', '88', 'Threshold akurasi minimum (%)', '2026-11-18 17:53:30', 1),
(11, 'ai', 'confidence_level', '95', 'Level kepercayaan prediksi (%)', '2026-11-18 17:53:30', 1),
(12, 'ai', 'retrain_interval', '30', 'Interval retrain otomatis (hari)', '2026-11-18 17:53:30', 1),
(13, 'ai', 'auto_retrain', 'true', 'Aktifkan retrain otomatis (true/false)', '2026-11-18 17:53:30', 1),
(14, 'ai', 'last_trained', '2026-12-06 13:09:39', 'Timestamp terakhir model dilatih', '2026-12-06 06:09:39', 1),
(15, 'ai', 'data_points', '102', 'Jumlah data points yang digunakan untuk training', '2026-11-21 23:21:55', 1);

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int NOT NULL,
  `username` varchar(50) COLLATE utf8mb4_unicode_ci NOT NULL,
  `email` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL,
  `password_hash` varchar(255) COLLATE utf8mb4_unicode_ci NOT NULL,
  `role` enum('admin','super_admin') COLLATE utf8mb4_unicode_ci DEFAULT 'admin',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `full_name` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT 'Administrator'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `username`, `email`, `password_hash`, `role`, `created_at`, `full_name`) VALUES
(1, 'admin', 'laodemuhammadfitrah2@gmail.com', '$2b$12$9ZEWoCgJ9OEO.2/4QCGF5uQBb.VGOils7EQuPU71aiuCJDwy8AhYi', 'admin', '2026-11-16 13:42:46', 'Administrator2');

-- --------------------------------------------------------

--
-- Table structure for table `visitor_activities`
--

CREATE TABLE `visitor_activities` (
  `id` int NOT NULL,
  `session_id` int NOT NULL,
  `destination_id` int NOT NULL,
  `arrival_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `departure_time` timestamp NULL DEFAULT NULL,
  `duration_minutes` int DEFAULT '0',
  `sequence_order` int DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `visitor_activities`
--

INSERT INTO `visitor_activities` (`id`, `session_id`, `destination_id`, `arrival_time`, `departure_time`, `duration_minutes`, `sequence_order`) VALUES
(1, 1, 1, '2026-11-16 14:27:46', NULL, 0, 1),
(2, 2, 2, '2026-11-16 14:59:25', '2026-11-16 16:00:25', 81, 1),
(3, 3, 2, '2026-11-03 08:24:48', '2026-11-03 08:53:48', 81, 1),
(4, 4, 3, '2026-11-20 05:53:48', '2026-11-20 06:59:48', 30, 1),
(5, 5, 3, '2026-11-05 06:44:48', '2026-11-05 07:40:48', 38, 1),
(6, 6, 3, '2026-11-21 02:39:48', '2026-11-21 03:37:48', 51, 1),
(7, 7, 3, '2026-11-13 09:44:48', '2026-11-13 10:43:48', 49, 1),
(8, 8, 2, '2026-11-14 05:01:48', '2026-11-14 06:07:48', 64, 1),
(9, 9, 1, '2026-11-02 23:50:48', '2026-11-03 01:08:48', 59, 1),
(10, 10, 1, '2026-11-01 11:18:48', '2026-11-01 11:48:48', 50, 1),
(11, 11, 2, '2026-10-31 01:04:48', '2026-10-31 02:11:48', 31, 1),
(12, 12, 3, '2026-11-12 04:30:48', '2026-11-12 06:02:48', 83, 1),
(13, 13, 2, '2026-11-16 00:00:48', '2026-11-16 01:16:48', 81, 1),
(14, 14, 2, '2026-11-12 02:40:48', '2026-11-12 03:56:48', 83, 1),
(15, 15, 3, '2026-10-29 00:33:48', '2026-10-29 01:38:48', 33, 1),
(16, 16, 1, '2026-10-29 03:56:48', '2026-10-29 05:15:48', 79, 1),
(17, 17, 3, '2026-11-06 03:28:48', '2026-11-06 03:59:48', 49, 1),
(18, 18, 1, '2026-11-21 01:39:48', '2026-11-21 02:57:48', 56, 1),
(19, 19, 3, '2026-11-19 10:17:48', '2026-11-19 10:55:48', 39, 1),
(20, 20, 2, '2026-11-05 05:11:48', '2026-11-05 06:12:48', 88, 1),
(21, 21, 2, '2026-11-12 00:34:48', '2026-11-12 01:49:48', 82, 1),
(22, 22, 3, '2026-10-25 01:10:48', '2026-10-25 02:01:48', 36, 1),
(23, 23, 2, '2026-10-28 02:38:48', '2026-10-28 03:08:48', 89, 1),
(24, 24, 2, '2026-11-15 00:03:48', '2026-11-15 01:25:48', 64, 1),
(25, 25, 1, '2026-11-17 08:23:48', '2026-11-17 09:16:48', 57, 1),
(26, 26, 1, '2026-10-26 01:22:48', '2026-10-26 02:21:48', 52, 1),
(27, 27, 3, '2026-11-13 10:02:48', '2026-11-13 10:38:48', 53, 1),
(28, 28, 1, '2026-11-12 07:35:48', '2026-11-12 08:55:48', 34, 1),
(29, 29, 2, '2026-11-03 00:53:48', '2026-11-03 02:21:48', 86, 1),
(30, 30, 1, '2026-11-08 00:36:48', '2026-11-08 01:28:48', 39, 1),
(31, 31, 2, '2026-11-07 09:00:48', '2026-11-07 10:30:48', 33, 1),
(32, 32, 3, '2026-10-24 05:00:48', '2026-10-24 06:23:48', 30, 1),
(33, 33, 2, '2026-11-12 02:54:48', '2026-11-12 03:29:48', 81, 1),
(34, 34, 1, '2026-11-17 08:58:48', '2026-11-17 10:12:48', 36, 1),
(35, 35, 1, '2026-11-10 00:53:48', '2026-11-10 01:19:48', 63, 1),
(36, 36, 2, '2026-11-15 01:47:48', '2026-11-15 02:10:48', 51, 1),
(37, 37, 3, '2026-11-02 04:50:48', '2026-11-02 05:53:48', 45, 1),
(38, 38, 2, '2026-10-27 07:15:48', '2026-10-27 07:37:48', 45, 1),
(39, 39, 1, '2026-11-14 06:18:48', '2026-11-14 07:37:48', 65, 1),
(40, 40, 2, '2026-11-02 00:59:48', '2026-11-02 01:48:48', 89, 1),
(41, 41, 3, '2026-10-28 11:00:48', '2026-10-28 11:50:48', 72, 1),
(42, 42, 1, '2026-10-25 06:14:48', '2026-10-25 07:19:48', 45, 1),
(43, 43, 2, '2026-11-05 09:54:48', '2026-11-05 10:56:48', 50, 1),
(44, 44, 1, '2026-11-11 00:50:48', '2026-11-11 01:58:48', 30, 1),
(45, 45, 2, '2026-11-09 09:51:48', '2026-11-09 10:24:48', 47, 1),
(46, 46, 3, '2026-10-24 11:26:48', '2026-10-24 12:33:48', 50, 1),
(47, 47, 2, '2026-11-05 10:00:48', '2026-11-05 10:52:48', 67, 1),
(48, 48, 1, '2026-10-28 10:22:48', '2026-10-28 11:43:48', 69, 1),
(49, 49, 3, '2026-11-17 05:27:48', '2026-11-17 05:59:48', 55, 1),
(50, 50, 3, '2026-11-21 02:43:48', '2026-11-21 03:17:48', 33, 1),
(51, 51, 1, '2026-11-10 01:02:48', '2026-11-10 02:21:48', 52, 1),
(52, 52, 1, '2026-10-30 09:29:48', '2026-10-30 11:04:48', 50, 1),
(53, 53, 3, '2026-11-02 04:40:48', '2026-11-02 05:56:48', 73, 1),
(54, 54, 2, '2026-10-28 00:24:48', '2026-10-28 01:17:48', 45, 1),
(55, 55, 1, '2026-11-05 00:00:48', '2026-11-05 01:26:48', 47, 1),
(56, 56, 3, '2026-11-07 06:58:48', '2026-11-07 08:29:48', 37, 1),
(57, 57, 1, '2026-10-27 03:14:48', '2026-10-27 03:59:48', 47, 1),
(58, 58, 1, '2026-10-30 09:01:48', '2026-10-30 10:13:48', 60, 1),
(59, 59, 1, '2026-11-15 01:36:48', '2026-11-15 03:08:48', 43, 1),
(60, 60, 2, '2026-10-29 05:41:48', '2026-10-29 06:33:48', 85, 1),
(61, 61, 1, '2026-10-25 02:55:48', '2026-10-25 03:41:48', 89, 1),
(62, 62, 1, '2026-11-02 04:27:48', '2026-11-02 05:42:48', 43, 1),
(63, 63, 3, '2026-11-15 05:28:48', '2026-11-15 06:25:48', 87, 1),
(64, 64, 2, '2026-11-18 07:22:48', '2026-11-18 08:24:48', 78, 1),
(65, 65, 3, '2026-10-24 11:10:48', '2026-10-24 12:01:48', 69, 1),
(66, 66, 2, '2026-11-02 09:49:48', '2026-11-02 10:29:48', 46, 1),
(67, 67, 3, '2026-11-17 05:11:48', '2026-11-17 05:49:48', 36, 1),
(68, 68, 1, '2026-11-10 06:08:48', '2026-11-10 06:46:48', 68, 1),
(69, 69, 2, '2026-11-08 03:24:48', '2026-11-08 04:11:48', 41, 1),
(70, 70, 1, '2026-11-20 11:11:48', '2026-11-20 11:57:48', 54, 1),
(71, 71, 3, '2026-10-31 07:05:48', '2026-10-31 08:09:48', 71, 1),
(72, 72, 1, '2026-11-08 09:05:48', '2026-11-08 10:43:48', 82, 1),
(73, 73, 2, '2026-10-26 01:18:48', '2026-10-26 01:56:48', 81, 1),
(74, 74, 2, '2026-11-13 06:09:48', '2026-11-13 07:01:48', 34, 1),
(75, 75, 1, '2026-11-04 03:11:48', '2026-11-04 04:28:48', 59, 1),
(76, 76, 1, '2026-11-11 02:49:48', '2026-11-11 04:13:48', 33, 1),
(77, 77, 2, '2026-11-03 10:03:48', '2026-11-03 11:26:48', 65, 1),
(78, 78, 1, '2026-10-31 04:17:48', '2026-10-31 05:14:48', 74, 1),
(79, 79, 1, '2026-11-19 03:59:48', '2026-11-19 04:44:48', 36, 1),
(80, 80, 1, '2026-10-25 04:19:48', '2026-10-25 05:36:48', 57, 1),
(81, 81, 1, '2026-11-12 09:24:48', '2026-11-12 09:49:48', 65, 1),
(82, 82, 3, '2026-11-20 02:54:48', '2026-11-20 03:53:48', 55, 1),
(83, 83, 1, '2026-11-05 09:50:48', '2026-11-05 11:05:48', 77, 1),
(84, 84, 1, '2026-11-20 10:21:48', '2026-11-20 11:43:48', 42, 1),
(85, 85, 3, '2026-11-13 04:16:48', '2026-11-13 05:50:48', 58, 1),
(86, 86, 2, '2026-10-29 03:53:48', '2026-10-29 05:09:48', 34, 1),
(87, 87, 3, '2026-11-09 02:36:48', '2026-11-09 03:39:48', 41, 1),
(88, 88, 1, '2026-11-04 11:29:48', '2026-11-04 12:40:48', 88, 1),
(89, 89, 3, '2026-11-07 03:17:48', '2026-11-07 04:37:48', 66, 1),
(90, 90, 2, '2026-11-11 04:17:48', '2026-11-11 04:57:48', 77, 1),
(91, 91, 3, '2026-10-28 05:13:48', '2026-10-28 05:52:48', 42, 1),
(92, 92, 2, '2026-10-24 04:17:48', '2026-10-24 05:16:48', 89, 1),
(93, 93, 2, '2026-11-21 02:28:48', '2026-11-21 03:08:48', 87, 1),
(94, 94, 1, '2026-11-15 06:35:48', '2026-11-15 07:58:48', 52, 1),
(95, 95, 2, '2026-11-22 03:00:48', '2026-11-22 04:12:48', 75, 1),
(96, 96, 2, '2026-11-10 09:09:48', '2026-11-10 10:12:48', 71, 1),
(97, 97, 1, '2026-11-20 00:45:48', '2026-11-20 01:44:48', 37, 1),
(98, 98, 2, '2026-11-14 04:49:48', '2026-11-14 06:03:48', 52, 1),
(99, 99, 3, '2026-11-12 09:06:48', '2026-11-12 10:20:48', 79, 1),
(100, 100, 2, '2026-10-26 05:34:48', '2026-10-26 06:31:48', 72, 1),
(101, 101, 1, '2026-11-13 09:30:48', '2026-11-13 10:27:48', 68, 1),
(102, 102, 3, '2026-11-19 00:48:48', '2026-11-19 01:23:48', 50, 1);

-- --------------------------------------------------------

--
-- Table structure for table `visitor_feedback`
--

CREATE TABLE `visitor_feedback` (
  `id` int NOT NULL,
  `session_id` int NOT NULL,
  `destination_id` int DEFAULT NULL,
  `rating` int DEFAULT NULL,
  `comments` text COLLATE utf8mb4_unicode_ci,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `sentiment_score` decimal(5,2) DEFAULT '0.00' COMMENT 'Skor dari -1.0 (sangat negatif) hingga 1.0 (sangat positif)',
  `sentiment_category` varchar(20) COLLATE utf8mb4_unicode_ci DEFAULT 'neutral' COMMENT 'positive, neutral, atau negative'
) ;

--
-- Dumping data for table `visitor_feedback`
--

INSERT INTO `visitor_feedback` (`id`, `session_id`, `destination_id`, `rating`, `comments`, `created_at`, `sentiment_score`, `sentiment_category`) VALUES
(1, 2, 1, 5, 'Pengalaman luar biasa!', '2026-11-16 16:01:14', 0.00, 'neutral');

-- --------------------------------------------------------

--
-- Table structure for table `visitor_sessions`
--

CREATE TABLE `visitor_sessions` (
  `id` int NOT NULL,
  `session_token` varchar(100) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'ID Unik Kunjungan',
  `origin_region` varchar(100) COLLATE utf8mb4_unicode_ci DEFAULT NULL COMMENT 'Asal daerah (opsional)',
  `group_size` int DEFAULT '1',
  `weather_condition` varchar(50) COLLATE utf8mb4_unicode_ci DEFAULT 'Tidak diketahui',
  `temperature` decimal(5,2) DEFAULT NULL,
  `start_time` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `end_time` timestamp NULL DEFAULT NULL,
  `total_duration_minutes` int DEFAULT '0',
  `status` enum('ongoing','completed') COLLATE utf8mb4_unicode_ci DEFAULT 'ongoing'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

--
-- Dumping data for table `visitor_sessions`
--

INSERT INTO `visitor_sessions` (`id`, `session_token`, `origin_region`, `group_size`, `weather_condition`, `temperature`, `start_time`, `end_time`, `total_duration_minutes`, `status`) VALUES
(1, 'VIS-23078311EE95', 'Kendari', 2, 'Tidak diketahui', NULL, '2026-11-16 14:26:28', NULL, 0, 'ongoing'),
(2, 'VIS-9EC693C3C9C5', 'Manual', 1, 'Tidak diketahui', NULL, '2026-11-16 14:45:25', '2026-11-16 20:29:25', 344, 'completed'),
(3, 'VIS-HIST-067535', 'Kendari', 2, 'Berawan', 28.10, '2026-11-03 08:06:48', '2026-11-03 09:31:48', 85, 'completed'),
(4, 'VIS-HIST-373311', 'Jakarta', 6, 'Hujan Ringan', 24.50, '2026-11-20 05:36:48', '2026-11-20 07:21:48', 105, 'completed'),
(5, 'VIS-HIST-355179', 'Jakarta', 1, 'Berawan', 32.80, '2026-11-05 06:41:48', '2026-11-05 09:25:48', 164, 'completed'),
(6, 'VIS-HIST-809461', 'Bau-Bau', 4, 'Cerah Berawan', 27.70, '2026-11-21 02:38:48', '2026-11-21 05:12:48', 154, 'completed'),
(7, 'VIS-HIST-705689', 'Bau-Bau', 6, 'Cerah Berawan', 32.90, '2026-11-13 09:41:48', '2026-11-13 12:14:48', 153, 'completed'),
(8, 'VIS-HIST-591476', 'Makassar', 4, 'Berawan', 33.60, '2026-11-14 04:54:48', '2026-11-14 07:44:48', 170, 'completed'),
(9, 'VIS-HIST-127981', 'Jakarta', 3, 'Hujan Ringan', 29.80, '2026-11-02 23:40:48', '2026-11-03 00:53:48', 73, 'completed'),
(10, 'VIS-HIST-633660', 'Bau-Bau', 2, 'Cerah Berawan', 24.90, '2026-11-01 11:06:48', '2026-11-01 12:40:48', 94, 'completed'),
(11, 'VIS-HIST-448479', 'Surabaya', 4, 'Berawan', 24.80, '2026-10-31 00:47:48', '2026-10-31 03:31:48', 164, 'completed'),
(12, 'VIS-HIST-713529', 'Makassar', 3, 'Hujan Ringan', 29.70, '2026-11-12 04:24:48', '2026-11-12 07:20:48', 176, 'completed'),
(13, 'VIS-HIST-145388', 'Kendari', 4, 'Berawan', 25.40, '2026-11-16 00:00:48', '2026-11-16 01:02:48', 62, 'completed'),
(14, 'VIS-HIST-783665', 'Bau-Bau', 2, 'Cerah Berawan', 30.20, '2026-11-12 02:40:48', '2026-11-12 04:39:48', 119, 'completed'),
(15, 'VIS-HIST-134042', 'Surabaya', 4, 'Cerah Berawan', 29.40, '2026-10-29 00:19:48', '2026-10-29 03:57:48', 218, 'completed'),
(16, 'VIS-HIST-395055', 'Makassar', 4, 'Hujan Ringan', 25.30, '2026-10-29 03:50:48', '2026-10-29 05:37:48', 107, 'completed'),
(17, 'VIS-HIST-683952', 'Kendari', 1, 'Cerah', 25.20, '2026-11-06 03:14:48', '2026-11-06 05:17:48', 123, 'completed'),
(18, 'VIS-HIST-882605', 'Kendari', 4, 'Berawan', 31.60, '2026-11-21 01:29:48', '2026-11-21 05:02:48', 213, 'completed'),
(19, 'VIS-HIST-801125', 'Jakarta', 2, 'Berawan', 27.20, '2026-11-19 10:08:48', '2026-11-19 11:31:48', 83, 'completed'),
(20, 'VIS-HIST-376006', 'Surabaya', 3, 'Cerah Berawan', 28.70, '2026-11-05 05:01:48', '2026-11-05 06:37:48', 96, 'completed'),
(21, 'VIS-HIST-121953', 'Kendari', 4, 'Cerah Berawan', 26.10, '2026-11-12 00:19:48', '2026-11-12 04:08:48', 229, 'completed'),
(22, 'VIS-HIST-816700', 'Bau-Bau', 6, 'Cerah', 29.90, '2026-10-25 00:59:48', '2026-10-25 02:33:48', 94, 'completed'),
(23, 'VIS-HIST-250778', 'Bau-Bau', 4, 'Berawan', 32.90, '2026-10-28 02:21:48', '2026-10-28 05:58:48', 217, 'completed'),
(24, 'VIS-HIST-960984', 'Kendari', 5, 'Berawan', 28.80, '2026-11-14 23:49:48', '2026-11-15 03:45:48', 236, 'completed'),
(25, 'VIS-HIST-346345', 'Makassar', 3, 'Cerah', 33.60, '2026-11-17 08:13:48', '2026-11-17 09:56:48', 103, 'completed'),
(26, 'VIS-HIST-404948', 'Kendari', 3, 'Hujan Ringan', 27.40, '2026-10-26 01:20:48', '2026-10-26 03:32:48', 132, 'completed'),
(27, 'VIS-HIST-951970', 'Jakarta', 6, 'Cerah', 26.30, '2026-11-13 09:44:48', '2026-11-13 11:44:48', 120, 'completed'),
(28, 'VIS-HIST-417789', 'Makassar', 5, 'Berawan', 32.50, '2026-11-12 07:17:48', '2026-11-12 11:03:48', 226, 'completed'),
(29, 'VIS-HIST-083230', 'Surabaya', 1, 'Berawan', 30.40, '2026-11-03 00:53:48', '2026-11-03 04:02:48', 189, 'completed'),
(30, 'VIS-HIST-499531', 'Bau-Bau', 3, 'Berawan', 25.80, '2026-11-08 00:23:48', '2026-11-08 03:26:48', 183, 'completed'),
(31, 'VIS-HIST-950441', 'Makassar', 2, 'Hujan Ringan', 27.50, '2026-11-07 08:59:48', '2026-11-07 10:31:48', 92, 'completed'),
(32, 'VIS-HIST-411333', 'Kendari', 5, 'Berawan', 27.30, '2026-10-24 04:53:48', '2026-10-24 06:32:48', 99, 'completed'),
(33, 'VIS-HIST-853260', 'Makassar', 6, 'Hujan Ringan', 27.80, '2026-11-12 02:44:48', '2026-11-12 05:12:48', 148, 'completed'),
(34, 'VIS-HIST-004790', 'Surabaya', 3, 'Cerah Berawan', 28.90, '2026-11-17 08:47:48', '2026-11-17 11:34:48', 167, 'completed'),
(35, 'VIS-HIST-094576', 'Surabaya', 5, 'Cerah', 26.10, '2026-11-10 00:34:48', '2026-11-10 04:24:48', 230, 'completed'),
(36, 'VIS-HIST-435893', 'Bau-Bau', 3, 'Cerah', 27.40, '2026-11-15 01:29:48', '2026-11-15 02:46:48', 77, 'completed'),
(37, 'VIS-HIST-303662', 'Bau-Bau', 4, 'Berawan', 30.30, '2026-11-02 04:39:48', '2026-11-02 08:31:48', 232, 'completed'),
(38, 'VIS-HIST-671060', 'Bau-Bau', 2, 'Cerah', 33.10, '2026-10-27 06:57:48', '2026-10-27 09:13:48', 136, 'completed'),
(39, 'VIS-HIST-846536', 'Bau-Bau', 6, 'Berawan', 30.40, '2026-11-14 06:08:48', '2026-11-14 09:52:48', 224, 'completed'),
(40, 'VIS-HIST-166812', 'Surabaya', 1, 'Hujan Ringan', 30.00, '2026-11-02 00:49:48', '2026-11-02 01:51:48', 62, 'completed'),
(41, 'VIS-HIST-214432', 'Makassar', 5, 'Hujan Ringan', 27.00, '2026-10-28 10:43:48', '2026-10-28 12:38:48', 115, 'completed'),
(42, 'VIS-HIST-965476', 'Surabaya', 5, 'Berawan', 29.70, '2026-10-25 06:02:48', '2026-10-25 08:09:48', 127, 'completed'),
(43, 'VIS-HIST-220790', 'Bau-Bau', 3, 'Berawan', 26.80, '2026-11-05 09:48:48', '2026-11-05 11:23:48', 95, 'completed'),
(44, 'VIS-HIST-670403', 'Bau-Bau', 4, 'Cerah Berawan', 29.10, '2026-11-11 00:45:48', '2026-11-11 02:06:48', 81, 'completed'),
(45, 'VIS-HIST-445206', 'Jakarta', 1, 'Cerah Berawan', 33.20, '2026-11-09 09:34:48', '2026-11-09 11:20:48', 106, 'completed'),
(46, 'VIS-HIST-562208', 'Kendari', 4, 'Cerah Berawan', 32.90, '2026-10-24 11:13:48', '2026-10-24 14:13:48', 180, 'completed'),
(47, 'VIS-HIST-320217', 'Surabaya', 5, 'Cerah', 32.60, '2026-11-05 09:56:48', '2026-11-05 11:59:48', 123, 'completed'),
(48, 'VIS-HIST-741832', 'Kendari', 3, 'Cerah', 25.30, '2026-10-28 10:12:48', '2026-10-28 11:18:48', 66, 'completed'),
(49, 'VIS-HIST-913947', 'Kendari', 1, 'Berawan', 32.90, '2026-11-17 05:15:48', '2026-11-17 08:42:48', 207, 'completed'),
(50, 'VIS-HIST-440429', 'Bau-Bau', 2, 'Hujan Ringan', 24.40, '2026-11-21 02:36:48', '2026-11-21 04:24:48', 108, 'completed'),
(51, 'VIS-HIST-284313', 'Makassar', 5, 'Hujan Ringan', 26.40, '2026-11-10 00:49:48', '2026-11-10 02:35:48', 106, 'completed'),
(52, 'VIS-HIST-784836', 'Makassar', 5, 'Cerah', 32.30, '2026-10-30 09:27:48', '2026-10-30 12:51:48', 204, 'completed'),
(53, 'VIS-HIST-004866', 'Bau-Bau', 4, 'Cerah', 30.80, '2026-11-02 04:35:48', '2026-11-02 07:03:48', 148, 'completed'),
(54, 'VIS-HIST-726520', 'Bau-Bau', 5, 'Hujan Ringan', 32.60, '2026-10-28 00:12:48', '2026-10-28 04:11:48', 239, 'completed'),
(55, 'VIS-HIST-993073', 'Makassar', 6, 'Cerah Berawan', 30.40, '2026-11-04 23:52:48', '2026-11-05 02:01:48', 129, 'completed'),
(56, 'VIS-HIST-099448', 'Bau-Bau', 4, 'Hujan Ringan', 32.60, '2026-11-07 06:58:48', '2026-11-07 10:20:48', 202, 'completed'),
(57, 'VIS-HIST-752224', 'Kendari', 5, 'Cerah', 30.40, '2026-10-27 03:13:48', '2026-10-27 06:30:48', 197, 'completed'),
(58, 'VIS-HIST-618220', 'Kendari', 1, 'Cerah', 31.80, '2026-10-30 08:45:48', '2026-10-30 10:27:48', 102, 'completed'),
(59, 'VIS-HIST-607027', 'Jakarta', 4, 'Cerah Berawan', 32.20, '2026-11-15 01:36:48', '2026-11-15 05:17:48', 221, 'completed'),
(60, 'VIS-HIST-188335', 'Bau-Bau', 6, 'Hujan Ringan', 32.40, '2026-10-29 05:26:48', '2026-10-29 08:52:48', 206, 'completed'),
(61, 'VIS-HIST-624239', 'Jakarta', 1, 'Berawan', 33.40, '2026-10-25 02:48:48', '2026-10-25 06:37:48', 229, 'completed'),
(62, 'VIS-HIST-051260', 'Bau-Bau', 6, 'Cerah Berawan', 28.80, '2026-11-02 04:17:48', '2026-11-02 05:53:48', 96, 'completed'),
(63, 'VIS-HIST-122406', 'Kendari', 4, 'Hujan Ringan', 26.60, '2026-11-15 05:21:48', '2026-11-15 06:33:48', 72, 'completed'),
(64, 'VIS-HIST-600887', 'Makassar', 3, 'Cerah', 26.60, '2026-11-18 07:22:48', '2026-11-18 09:38:48', 136, 'completed'),
(65, 'VIS-HIST-980680', 'Kendari', 5, 'Cerah', 30.90, '2026-10-24 11:06:48', '2026-10-24 13:31:48', 145, 'completed'),
(66, 'VIS-HIST-782131', 'Surabaya', 6, 'Cerah Berawan', 32.40, '2026-11-02 09:39:48', '2026-11-02 11:30:48', 111, 'completed'),
(67, 'VIS-HIST-186798', 'Bau-Bau', 3, 'Berawan', 26.30, '2026-11-17 05:00:48', '2026-11-17 06:50:48', 110, 'completed'),
(68, 'VIS-HIST-300625', 'Surabaya', 2, 'Berawan', 27.00, '2026-11-10 05:51:48', '2026-11-10 07:36:48', 105, 'completed'),
(69, 'VIS-HIST-678411', 'Bau-Bau', 3, 'Cerah Berawan', 26.20, '2026-11-08 03:18:48', '2026-11-08 06:30:48', 192, 'completed'),
(70, 'VIS-HIST-249655', 'Bau-Bau', 2, 'Berawan', 26.90, '2026-11-20 10:54:48', '2026-11-20 14:19:48', 205, 'completed'),
(71, 'VIS-HIST-232082', 'Makassar', 5, 'Hujan Ringan', 32.30, '2026-10-31 07:01:48', '2026-10-31 09:46:48', 165, 'completed'),
(72, 'VIS-HIST-391088', 'Bau-Bau', 2, 'Cerah Berawan', 30.20, '2026-11-08 09:05:48', '2026-11-08 11:23:48', 138, 'completed'),
(73, 'VIS-HIST-945618', 'Surabaya', 4, 'Cerah Berawan', 29.50, '2026-10-26 01:04:48', '2026-10-26 04:30:48', 206, 'completed'),
(74, 'VIS-HIST-541750', 'Kendari', 5, 'Cerah', 32.00, '2026-11-13 05:56:48', '2026-11-13 08:26:48', 150, 'completed'),
(75, 'VIS-HIST-815577', 'Jakarta', 6, 'Cerah', 27.00, '2026-11-04 03:03:48', '2026-11-04 05:45:48', 162, 'completed'),
(76, 'VIS-HIST-485271', 'Bau-Bau', 2, 'Berawan', 28.00, '2026-11-11 02:39:48', '2026-11-11 05:36:48', 177, 'completed'),
(77, 'VIS-HIST-990400', 'Jakarta', 5, 'Hujan Ringan', 25.90, '2026-11-03 09:49:48', '2026-11-03 11:44:48', 115, 'completed'),
(78, 'VIS-HIST-500721', 'Surabaya', 1, 'Cerah Berawan', 26.30, '2026-10-31 04:07:48', '2026-10-31 05:23:48', 76, 'completed'),
(79, 'VIS-HIST-231451', 'Bau-Bau', 5, 'Cerah Berawan', 30.60, '2026-11-19 03:56:48', '2026-11-19 05:22:48', 86, 'completed'),
(80, 'VIS-HIST-048397', 'Makassar', 1, 'Hujan Ringan', 27.70, '2026-10-25 04:11:48', '2026-10-25 08:05:48', 234, 'completed'),
(81, 'VIS-HIST-281685', 'Makassar', 4, 'Hujan Ringan', 27.60, '2026-11-12 09:08:48', '2026-11-12 12:47:48', 219, 'completed'),
(82, 'VIS-HIST-400492', 'Surabaya', 3, 'Cerah', 30.90, '2026-11-20 02:37:48', '2026-11-20 03:38:48', 61, 'completed'),
(83, 'VIS-HIST-998254', 'Surabaya', 5, 'Hujan Ringan', 26.10, '2026-11-05 09:49:48', '2026-11-05 13:13:48', 204, 'completed'),
(84, 'VIS-HIST-272413', 'Jakarta', 6, 'Cerah', 32.40, '2026-11-20 10:17:48', '2026-11-20 11:31:48', 74, 'completed'),
(85, 'VIS-HIST-168029', 'Makassar', 1, 'Cerah', 26.20, '2026-11-13 04:16:48', '2026-11-13 05:59:48', 103, 'completed'),
(86, 'VIS-HIST-541219', 'Kendari', 4, 'Berawan', 28.80, '2026-10-29 03:38:48', '2026-10-29 06:02:48', 144, 'completed'),
(87, 'VIS-HIST-677278', 'Surabaya', 4, 'Cerah Berawan', 27.40, '2026-11-09 02:25:48', '2026-11-09 04:27:48', 122, 'completed'),
(88, 'VIS-HIST-262991', 'Makassar', 5, 'Cerah', 31.50, '2026-11-04 11:20:48', '2026-11-04 13:33:48', 133, 'completed'),
(89, 'VIS-HIST-168916', 'Bau-Bau', 3, 'Hujan Ringan', 30.40, '2026-11-07 03:08:48', '2026-11-07 06:15:48', 187, 'completed'),
(90, 'VIS-HIST-318941', 'Jakarta', 3, 'Cerah', 28.90, '2026-11-11 04:14:48', '2026-11-11 05:49:48', 95, 'completed'),
(91, 'VIS-HIST-390217', 'Bau-Bau', 2, 'Hujan Ringan', 30.10, '2026-10-28 05:04:48', '2026-10-28 06:12:48', 68, 'completed'),
(92, 'VIS-HIST-215140', 'Makassar', 4, 'Berawan', 25.50, '2026-10-24 04:08:48', '2026-10-24 06:12:48', 124, 'completed'),
(93, 'VIS-HIST-797215', 'Bau-Bau', 3, 'Cerah', 25.80, '2026-11-21 02:13:48', '2026-11-21 05:14:48', 181, 'completed'),
(94, 'VIS-HIST-768419', 'Makassar', 2, 'Berawan', 26.70, '2026-11-15 06:32:48', '2026-11-15 08:59:48', 147, 'completed'),
(95, 'VIS-HIST-138543', 'Surabaya', 6, 'Cerah Berawan', 25.80, '2026-11-22 02:47:48', '2026-11-22 04:35:48', 108, 'completed'),
(96, 'VIS-HIST-684064', 'Surabaya', 3, 'Berawan', 24.20, '2026-11-10 09:06:48', '2026-11-10 11:49:48', 163, 'completed'),
(97, 'VIS-HIST-456605', 'Makassar', 5, 'Cerah Berawan', 29.40, '2026-11-20 00:39:48', '2026-11-20 03:19:48', 160, 'completed'),
(98, 'VIS-HIST-366610', 'Makassar', 6, 'Cerah', 30.40, '2026-11-14 04:43:48', '2026-11-14 06:46:48', 123, 'completed'),
(99, 'VIS-HIST-786260', 'Kendari', 5, 'Cerah Berawan', 28.60, '2026-11-12 09:06:48', '2026-11-12 12:15:48', 189, 'completed'),
(100, 'VIS-HIST-329549', 'Makassar', 3, 'Hujan Ringan', 28.10, '2026-10-26 05:24:48', '2026-10-26 08:03:48', 159, 'completed'),
(101, 'VIS-HIST-628325', 'Surabaya', 4, 'Hujan Ringan', 26.50, '2026-11-13 09:19:48', '2026-11-13 12:52:48', 213, 'completed'),
(102, 'VIS-HIST-377453', 'Kendari', 4, 'Cerah Berawan', 25.60, '2026-11-19 00:31:48', '2026-11-19 04:19:48', 228, 'completed');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `ai_recommendations`
--
ALTER TABLE `ai_recommendations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `contact_messages`
--
ALTER TABLE `contact_messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_contact_status` (`status`),
  ADD KEY `idx_contact_category` (`category`);

--
-- Indexes for table `destinations`
--
ALTER TABLE `destinations`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `destination_galleries`
--
ALTER TABLE `destination_galleries`
  ADD PRIMARY KEY (`id`),
  ADD KEY `destination_id` (`destination_id`);

--
-- Indexes for table `destination_predictions`
--
ALTER TABLE `destination_predictions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `destination_id` (`destination_id`);

--
-- Indexes for table `destination_qr_codes`
--
ALTER TABLE `destination_qr_codes`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `qr_code_string` (`qr_code_string`),
  ADD KEY `destination_id` (`destination_id`),
  ADD KEY `idx_qr_active` (`is_active`);

--
-- Indexes for table `download_logs`
--
ALTER TABLE `download_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `facilities`
--
ALTER TABLE `facilities`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `idx_token` (`token`),
  ADD KEY `idx_expires` (`expires_at`);

--
-- Indexes for table `site_contents`
--
ALTER TABLE `site_contents`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `site_guidelines`
--
ALTER TABLE `site_guidelines`
  ADD PRIMARY KEY (`id`),
  ADD KEY `fk_guideline_destination` (`destination_id`);

--
-- Indexes for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `setting_key` (`setting_key`),
  ADD KEY `updated_by` (`updated_by`),
  ADD KEY `idx_category` (`category`),
  ADD KEY `idx_key` (`setting_key`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`);

--
-- Indexes for table `visitor_activities`
--
ALTER TABLE `visitor_activities`
  ADD PRIMARY KEY (`id`),
  ADD KEY `destination_id` (`destination_id`),
  ADD KEY `idx_activity_session_dest` (`session_id`,`destination_id`);

--
-- Indexes for table `visitor_feedback`
--
ALTER TABLE `visitor_feedback`
  ADD PRIMARY KEY (`id`),
  ADD KEY `session_id` (`session_id`),
  ADD KEY `idx_feedback_destination` (`destination_id`),
  ADD KEY `idx_feedback_sentiment` (`sentiment_category`);

--
-- Indexes for table `visitor_sessions`
--
ALTER TABLE `visitor_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `session_token` (`session_token`),
  ADD KEY `idx_session_status` (`status`),
  ADD KEY `idx_session_start_time` (`start_time`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `ai_recommendations`
--
ALTER TABLE `ai_recommendations`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `contact_messages`
--
ALTER TABLE `contact_messages`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `destinations`
--
ALTER TABLE `destinations`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `destination_galleries`
--
ALTER TABLE `destination_galleries`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `destination_predictions`
--
ALTER TABLE `destination_predictions`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `destination_qr_codes`
--
ALTER TABLE `destination_qr_codes`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `download_logs`
--
ALTER TABLE `download_logs`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `facilities`
--
ALTER TABLE `facilities`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `password_resets`
--
ALTER TABLE `password_resets`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `site_contents`
--
ALTER TABLE `site_contents`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `site_guidelines`
--
ALTER TABLE `site_guidelines`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT for table `system_settings`
--
ALTER TABLE `system_settings`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=3;

--
-- AUTO_INCREMENT for table `visitor_activities`
--
ALTER TABLE `visitor_activities`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=103;

--
-- AUTO_INCREMENT for table `visitor_feedback`
--
ALTER TABLE `visitor_feedback`
  MODIFY `id` int NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `visitor_sessions`
--
ALTER TABLE `visitor_sessions`
  MODIFY `id` int NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=103;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `destination_galleries`
--
ALTER TABLE `destination_galleries`
  ADD CONSTRAINT `destination_galleries_ibfk_1` FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `destination_predictions`
--
ALTER TABLE `destination_predictions`
  ADD CONSTRAINT `destination_predictions_ibfk_1` FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `destination_qr_codes`
--
ALTER TABLE `destination_qr_codes`
  ADD CONSTRAINT `destination_qr_codes_ibfk_1` FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `download_logs`
--
ALTER TABLE `download_logs`
  ADD CONSTRAINT `download_logs_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `password_resets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `site_guidelines`
--
ALTER TABLE `site_guidelines`
  ADD CONSTRAINT `fk_guideline_destination` FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `system_settings`
--
ALTER TABLE `system_settings`
  ADD CONSTRAINT `system_settings_ibfk_1` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `visitor_activities`
--
ALTER TABLE `visitor_activities`
  ADD CONSTRAINT `visitor_activities_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `visitor_sessions` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `visitor_activities_ibfk_2` FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `visitor_feedback`
--
ALTER TABLE `visitor_feedback`
  ADD CONSTRAINT `fk_feedback_destination` FOREIGN KEY (`destination_id`) REFERENCES `destinations` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `visitor_feedback_ibfk_1` FOREIGN KEY (`session_id`) REFERENCES `visitor_sessions` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
