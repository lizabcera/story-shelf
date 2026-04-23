<?php
header("Content-Type: application/json");

// Database connection
$servername = "localhost";
$username = "root";
$password = ""; // change if needed
$dbname = "storyshelf_db";

$conn = new mysqli($servername, $username, $password, $dbname);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["success" => false, "error" => "Database connection failed"]);
    exit;
}

// Handle GET: fetch stories
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $sql = "SELECT * FROM stories ORDER BY id DESC";
    $result = $conn->query($sql);
    $stories = [];
    while ($row = $result->fetch_assoc()) {
        $row['chapters'] = json_decode($row['chapters']); // convert JSON string to array
        $stories[] = $row;
    }
    echo json_encode($stories);
    exit;
}

// Handle POST: create new story
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $title = $_POST['title'] ?? '';
    $genre = $_POST['genre'] ?? '';
    $description = $_POST['description'] ?? '';
    $status = $_POST['status'] ?? 'Ongoing';
    $chapters = $_POST['chapters'] ?? '[]'; // already JSON string

    // Handle image upload
    $imagePath = '';
    if (isset($_FILES['image']) && $_FILES['image']['error'] === UPLOAD_ERR_OK) {
        $uploadDir = "../uploads/";
        if (!file_exists($uploadDir)) mkdir($uploadDir, 0777, true);

        $imageName = time() . "_" . basename($_FILES['image']['name']);
        $targetFile = $uploadDir . $imageName;

        if (move_uploaded_file($_FILES['image']['tmp_name'], $targetFile)) {
            $imagePath = "uploads/" . $imageName; // relative path to use in HTML
        } else {
            echo json_encode(["success" => false, "error" => "Failed to upload image"]);
            exit;
        }
    }

    $stmt = $conn->prepare("INSERT INTO stories (title, genre, description, status, chapters, image) VALUES (?, ?, ?, ?, ?, ?)");
    $stmt->bind_param("ssssss", $title, $genre, $description, $status, $chapters, $imagePath);

    if ($stmt->execute()) {
        echo json_encode(["success" => true, "message" => "Story published"]);
    } else {
        http_response_code(500);
        echo json_encode(["success" => false, "error" => $stmt->error]);
    }

    $stmt->close();
    $conn->close();
    exit;
}

// Other methods not allowed
http_response_code(405);
echo json_encode(["success" => false, "error" => "Method not allowed"]);
exit;