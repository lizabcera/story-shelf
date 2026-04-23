<?php
header("Content-Type: application/json");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

// ─── Database connection ──────────────────────────────────────────────────────
$servername = "localhost";
$username   = "root";
$password   = "";
$dbname     = "storyshelf_db";

$conn = new mysqli($servername, $username, $password, $dbname);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database connection failed: " . $conn->connect_error]);
    exit;
}

// ─── GET: fetch all stories with chapters ─────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sql    = "SELECT * FROM stories ORDER BY id DESC";
    $result = $conn->query($sql);
    $stories = [];

    while ($story = $result->fetch_assoc()) {
        $stmtCh = $conn->prepare(
            "SELECT chapter_number, content FROM chapters WHERE story_id = ? ORDER BY chapter_number ASC"
        );
        $stmtCh->bind_param("i", $story['id']);
        $stmtCh->execute();
        $story['chapters'] = $stmtCh->get_result()->fetch_all(MYSQLI_ASSOC);
        $stmtCh->close();
        $stories[] = $story;
    }

    echo json_encode($stories);
    exit;
}

// ─── POST: CREATE or UPDATE ───────────────────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $id          = isset($_POST['id']) && $_POST['id'] !== '' ? (int)$_POST['id'] : null;
    $title       = trim($_POST['title']       ?? '');
    $genre       = trim($_POST['genre']       ?? '');
    $description = trim($_POST['description'] ?? '');
    $status      = trim($_POST['status']      ?? 'Ongoing');
    $chaptersArr = json_decode($_POST['chapters'] ?? '[]', true) ?? [];

    if (empty($title)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Title is required"]);
        exit;
    }

    // ── Image handling ────────────────────────────────────────────────────────
    $imagePath = trim($_POST['existing_image'] ?? '');

    if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {

        // Build upload directory relative to THIS file (api/stories.php → ../uploads/)
        $uploadDir = __DIR__ . "/../uploads/";

        // Create folder if it doesn't exist
        if (!file_exists($uploadDir)) {
            if (!mkdir($uploadDir, 0777, true)) {
                echo json_encode([
                    "success" => false,
                    "error"   => "Could not create uploads folder",
                    "path"    => $uploadDir
                ]);
                exit;
            }
        }

        // Check folder is writable
        if (!is_writable($uploadDir)) {
            // Try to fix permissions
            chmod($uploadDir, 0777);
            if (!is_writable($uploadDir)) {
                echo json_encode([
                    "success" => false,
                    "error"   => "Uploads folder is not writable. Please check folder permissions.",
                    "path"    => $uploadDir
                ]);
                exit;
            }
        }

        // Validate image type
        $allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
        $fileType     = mime_content_type($_FILES['image']['tmp_name']);
        if (!in_array($fileType, $allowedTypes)) {
            echo json_encode(["success" => false, "error" => "Invalid image type. Only JPG, PNG, GIF, WEBP allowed."]);
            exit;
        }

        // Validate file size (5MB max)
        if ($_FILES['image']['size'] > 5 * 1024 * 1024) {
            echo json_encode(["success" => false, "error" => "Image too large. Maximum size is 5MB."]);
            exit;
        }

        // Generate unique filename preserving extension
        $ext        = strtolower(pathinfo($_FILES['image']['name'], PATHINFO_EXTENSION));
        $imageName  = time() . '_' . uniqid() . '.' . $ext;
        $targetFile = $uploadDir . $imageName;

        if (move_uploaded_file($_FILES['image']['tmp_name'], $targetFile)) {
            $imagePath = "uploads/" . $imageName;
        } else {
            $err = error_get_last();
            echo json_encode([
                "success" => false,
                "error"   => "Image upload failed",
                "detail"  => $err['message'] ?? "move_uploaded_file returned false",
                "target"  => $targetFile
            ]);
            exit;
        }
    }

    // ── UPDATE existing story ─────────────────────────────────────────────────
    if ($id) {
        $stmt = $conn->prepare(
            "UPDATE stories SET title=?, genre=?, description=?, status=?, image=? WHERE id=?"
        );
        $stmt->bind_param("sssssi", $title, $genre, $description, $status, $imagePath, $id);

        if ($stmt->execute()) {
            // Replace chapters
            $conn->query("DELETE FROM chapters WHERE story_id = $id");
            if (!empty($chaptersArr)) {
                $chStmt = $conn->prepare(
                    "INSERT INTO chapters (story_id, chapter_number, content) VALUES (?, ?, ?)"
                );
                foreach ($chaptersArr as $index => $content) {
                    $num = $index + 1;
                    $chStmt->bind_param("iis", $id, $num, $content);
                    $chStmt->execute();
                }
                $chStmt->close();
            }
            echo json_encode(["success" => true, "message" => "Story updated successfully"]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => $stmt->error]);
        }
        $stmt->close();

    // ── CREATE new story ──────────────────────────────────────────────────────
    } else {
        $stmt = $conn->prepare(
            "INSERT INTO stories (title, genre, description, status, image) VALUES (?, ?, ?, ?, ?)"
        );
        $stmt->bind_param("sssss", $title, $genre, $description, $status, $imagePath);

        if ($stmt->execute()) {
            $storyId = $stmt->insert_id;

            if (!empty($chaptersArr)) {
                $chStmt = $conn->prepare(
                    "INSERT INTO chapters (story_id, chapter_number, content) VALUES (?, ?, ?)"
                );
                foreach ($chaptersArr as $index => $content) {
                    $num = $index + 1;
                    $chStmt->bind_param("iis", $storyId, $num, $content);
                    $chStmt->execute();
                }
                $chStmt->close();
            }

            echo json_encode(["success" => true, "message" => "Story published successfully"]);
        } else {
            http_response_code(500);
            echo json_encode(["success" => false, "error" => $stmt->error]);
        }
        $stmt->close();
    }
    exit;
}

// ─── DELETE: remove story and its chapters ────────────────────────────────────
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $id = $_GET['id'] ?? null;

    if (!$id || !is_numeric($id)) {
        http_response_code(400);
        echo json_encode(["success" => false, "error" => "Valid story ID required"]);
        exit;
    }
    $id = (int)$id;

    // Get image path before deleting so we can remove the file
    $row = $conn->query("SELECT image FROM stories WHERE id = $id")->fetch_assoc();

    // Delete chapters first (foreign key)
    $conn->query("DELETE FROM chapters WHERE story_id = $id");

    $stmt = $conn->prepare("DELETE FROM stories WHERE id = ?");
    $stmt->bind_param("i", $id);

    if ($stmt->execute()) {
        // Remove image file from disk if it exists
        if (!empty($row['image'])) {
            $filePath = __DIR__ . "/../" . $row['image'];
            if (file_exists($filePath)) {
                unlink($filePath);
            }
        }
        echo json_encode(["success" => true, "message" => "Story deleted"]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => $stmt->error]);
    }
    $stmt->close();
    exit;
}

// ─── Method not allowed ───────────────────────────────────────────────────────
http_response_code(405);
echo json_encode(["success" => false, "error" => "Method not allowed"]);
exit;