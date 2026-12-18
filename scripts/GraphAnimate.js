function drawGraph() {
    if (localStorage.getItem("tbRecords") === null) {
        alert("No records exist.");
        $(location).attr("href", "#pageMenu");
    }
    else {

        setupCanvas();

        var bpArr = [];
        var Datearr = [];

        getBloodPressureHistory(bpArr, Datearr);

        drawLines(bpArr, Datearr);

        labelAxes();
    }
}

function setupCanvas() {

    var c = document.getElementById("GraphCanvas");
    var ctx = c.getContext("2d");

    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, 500, 500);
}

function getBloodPressureHistory(bpArr, Datearr) {

    var tbRecords = JSON.parse(
        localStorage.getItem("tbRecords")
    );

    tbRecords.sort(compareDates);

    for (var i = 0; i < tbRecords.length; i++) {

        var date = new Date(tbRecords[i].Date);

        var m = date.getMonth() + 1;
        var d = date.getDate() + 1;

        Datearr[i] = m + "/" + d;

        bpArr[i] = parseFloat(tbRecords[i].Systolic);
    }
}

function drawLines(bpArr, Datearr) {

    new RGraph.Line("GraphCanvas", bpArr)
        .Set("labels", Datearr)
        .Set("colors", ["blue"])
        .Set("shadow", true)
        .Set("shadow.offsetx", 1)
        .Set("shadow.offsety", 1)
        .Set("linewidth", 2)
        .Set("numxticks", 6)
        .Set("xaxispos", "bottom")
        .Set("gutter.left", 50)
        .Set("tickmarks", "filledcircle")
        .Set("ticksize", 5)
        .Set("chart.title", "Blood Pressure History")
        .Draw();
}

function labelAxes() {

    var c = document.getElementById("GraphCanvas");
    var ctx = c.getContext("2d");

    ctx.font = "11px Georgia";
    ctx.fillStyle = "green";

    ctx.fillText("Date (MM/DD)", 400, 470);

    ctx.rotate(-Math.PI / 2);

    ctx.textAlign = "center";

    ctx.fillText("Blood Pressure (mmHg)", -250, 15);
}