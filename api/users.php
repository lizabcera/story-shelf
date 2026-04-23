<?php
include "config.php";

$data = json_decode(file_get_contents("php://input"), true);

$fullName = $data['fullName'];
$username = $data['username'];
$email    = $data['email'];
$password = password_hash($data['password'], PASSWORD_DEFAULT);

$sql = "INSERT INTO users (fullName, username, email, password, avatar, cover)
        VALUES (?, ?, ?, ?, '../assets/images/default-avatar.png', '../assets/images/default-cover.jpg')";

$stmt = $conn->prepare($sql);
$stmt->bind_param("ssss", $fullName, $username, $email, $password);

if ($stmt->execute()) {
    echo json_encode(["status"=>"success"]);
} else {
    echo json_encode(["status"=>"error"]);
}
?>