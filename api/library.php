<?php
header('Content-Type: application/json');
include '../config/db.php';  // ← your mysqli connection file

$method = $_SERVER['REQUEST_METHOD'];

$userId   = $_POST['user_id']   ?? $_GET['user_id']   ?? null;
$adminId  = $_POST['admin_id']  ?? $_GET['admin_id']  ?? null;

$isUser  = $userId  && is_numeric($userId);
$isAdmin = $adminId && is_numeric($adminId);

if (!$isUser && !$isAdmin) {
    http_response_code(401);
    echo json_encode(['success' => false, 'error' => 'Authentication required']);
    exit;
}

$id = $isUser ? (int)$userId : (int)$adminId;
$table = $isUser ? 'library' : 'admin_library';
$idColumn = $isUser ? 'user_id' : 'admin_id';

switch ($method) {
    case 'POST':
        // ADD to library
        $storyId = $_POST['story_id'] ?? null;
        if (!$storyId || !is_numeric($storyId)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'story_id required']);
            exit;
        }
        $storyId = (int)$storyId;

        $stmt = $conn->prepare("
            INSERT IGNORE INTO $table ($idColumn, story_id)
            VALUES (?, ?)
        ");
        $stmt->bind_param('ii', $id, $storyId);
        $success = $stmt->execute();
        $stmt->close();

        echo json_encode([
            'success' => $success,
            'message' => $success ? 'Added to library' : 'Already saved'
        ]);
        break;

    case 'GET':
        // GET saved stories
        $stmt = $conn->prepare("
            SELECT s.id, s.title, s.genre, s.description, s.status, s.image
            FROM $table l
            JOIN stories s ON l.story_id = s.id
            WHERE l.$idColumn = ?
            ORDER BY l.id DESC
        ");
        $stmt->bind_param('i', $id);
        $stmt->execute();
        $result = $stmt->get_result();

        $saved = [];
        while ($row = $result->fetch_assoc()) {
            // Attach chapters (matching your stories.php style)
            $ch = $conn->prepare("
                SELECT chapter_number, content 
                FROM chapters 
                WHERE story_id = ? 
                ORDER BY chapter_number ASC
            ");
            $ch->bind_param('i', $row['id']);
            $ch->execute();
            $chapRes = $ch->get_result();
            $row['chapters'] = $chapRes->fetch_all(MYSQLI_ASSOC);
            $ch->close();

            $saved[] = $row;
        }

        echo json_encode($saved);
        $stmt->close();
        break;

    case 'DELETE':
        $storyId = $_GET['story_id'] ?? $_POST['story_id'] ?? null;
        if (!$storyId || !is_numeric($storyId)) {
            http_response_code(400);
            echo json_encode(['success' => false, 'error' => 'story_id required']);
            exit;
        }
        $storyId = (int)$storyId;

        $stmt = $conn->prepare("
            DELETE FROM $table 
            WHERE $idColumn = ? AND story_id = ?
        ");
        $stmt->bind_param('ii', $id, $storyId);
        $success = $stmt->execute();
        $stmt->close();

        echo json_encode([
            'success' => $success,
            'message' => $success ? 'Removed from library' : 'Not found'
        ]);
        break;

    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'error' => 'Method not allowed']);
}