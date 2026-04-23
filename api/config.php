<?php
$conn = new mysqli("localhost","root","","storyshelf_db");
if($conn->connect_error){
    die("Connection Failed");
}
header("Content-Type: application/json");
?>