const express = require("express");
const app = express();
const cors = require("cors");
app.use(cors());
app.use(express.json());
const mysql = require("mysql2");
const db = mysql.createConnection({
    host: "localhost",
    user: "root",
    password: "GRPrak@081107",
    database: "cove_db",
    allowPublicKeyRetrieval: true
});

db.connect((err)=>{
    if(err){
        console.log("Mysql connection failed: ", err.message);
    }
    else{
        console.log("Mysql connected to cove_db");
    }
});

const PORT = 3000;

app.get("/", (req, res)=>{
    res.send("Cove backend is running!");
});

app.get("/api/hotels",(req, res)=>{
    db.query("SELECT * FROM hotels", (err, results)=>{
        if(err){
            res.status(500).send("Error: " + err.message);
        }
        else{
            res.json(results);
        }
    });
});

app.get("/api/hotels/:id",(req, res)=>{
    const hotelId = req.params.id;
    db.query("SELECT * FROM hotels WHERE id = ?",[hotelId], (err, hotelResults)=>{
        if(err){
            return res.status(500).send("Error: " + err.message);
        }
        if(hotelResults.length === 0){
            return res.status(404).send("Hotel not found");
        }
        const hotel = hotelResults[0];

        db.query("SELECT * FROM rooms WHERE hotel_id = ?",[hotelId],  (err, roomResults)=>{
            if(err){
                return res.status(500).send("Error: " + err.message);
            }
            hotel.room = roomResults;
            res.json(hotel);
        });
    });
});

app.post("/api/bookings", (req, res)=>{
    const { id, hotel_id, room_name, customer_name, email, phone, check_in, check_out, guests, total_price } = req.body;
    db.query(
        "INSERT INTO bookings (id, hotel_id, room_name, customer_name, email, phone, check_in, check_out, guests, total_price) VALUES (?,?,?,?,?,?,?,?,?,?)", [id, hotel_id, room_name, customer_name, email, phone, check_in, check_out, guests, total_price],
        (err, results)=>{
            if(err){
                return res.status(500).send("Error: " + err.message);
            }
            res.status(201).send("Booking created successfully!");
        }
    );
});

app.get("/api/bookings/", (req, res)=>{
    const email = req.query.email;
    let sql = "SELECT * FROM bookings";
    let values = [];
    if(email){
        sql += " WHERE email = ?";
        values.push(email);
    }
    db.query(sql, values, (err, results)=>{
        if(err){
            return res.status(500).send("Error: " + err.message);
        }
        res.json(results);
    });
});

app.delete("/api/bookings/:id", (req, res)=>{
    const bookingId = req.params.id;
    const selectQuery = "SELECT b.*, r.refundable FROM bookings b JOIN rooms r ON b.hotel_id = r.hotel_id AND b.room_name = r.name WHERE b.id = ?";
    db.query(selectQuery, [bookingId], (err, results)=>{
        if(err){
            return res.status(500).send("Error: " + err.message);
        }
        if(results.length === 0){
            return res.status(404).send("Booking not found");
        }

        const booking = results[0];
        const checkIn = new Date(booking.check_in);
        const now = new Date();
        const hoursLeft = (checkIn - now) / (1000 * 60 * 60);

        let refundAmount = 0;
        if(booking.refundable && hoursLeft >= 48){
            refundAmount = booking.total_price;
        }

        db.query("DELETE FROM bookings WHERE id = ?", [bookingId], (err, deleteResults)=>{
            if(err){
                return res.status(500).send("Error: " + err.message);
            }   

            res.status(200).json({
                message: "Booking cancelled successfully",
                refundAmount: refundAmount
            });
        });
    });
});


app.get("/api/reviews", (req, res)=>{
    const hotel_id = req.query.hotel_id;

    db.query("SELECT * FROM reviews WHERE hotel_id = ?", [hotel_id], (err, results)=>{
        if(err){
            return res.status(500).send("Error: " + err.message);
        }
        res.status(200).json(results);
    });
});

app.post("/api/reviews", (req, res)=>{
    const { hotel_id, user_name, rating, comment} = req.body;

    const sql = "INSERT INTO reviews (hotel_id, user_name, rating, comment) VALUES (?,?,?,?)";

    db.query(sql, [hotel_id, user_name, rating, comment], (err, results)=>{
        if(err){
            return res.status(500).send("Error: " + err.message);
        }
        res.status(201).json({message: "Review saved", id: results.insertId});
    });
});


app.listen(PORT, ()=>{
    console.log(`server is running on http://localhost:${PORT}`);
});