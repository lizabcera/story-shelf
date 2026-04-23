<?php

$host = "localhost";
$user = "root";
$password = "";
$database = "storyshelf_db";

$conn = new mysqli($host,$user,$password,$database);

if($conn->connect_error){
    die("Database connection failed");
}

?>